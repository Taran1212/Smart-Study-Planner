import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { generateToken } from "../utils/generateToken.js";

export const signup = async (req, res) => {
  const { name, email, password, dailyAvailableHours, username } = req.body;

  if (!name || !email || !password || !username) {
    return res.status(400).json({ message: "Name, email, password, and username are required" });
  }

  const existingEmail = await User.findOne({ email: email.toLowerCase() });
  if (existingEmail) {
    return res.status(400).json({ message: "Email already exists" });
  }

  const existingUsername = await User.findOne({ username: username.toLowerCase() });
  if (existingUsername) {
    return res.status(400).json({ message: "Username already taken" });
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const user = await User.create({
    name,
    username: username.toLowerCase(),
    email: email.toLowerCase(),
    password: hashedPassword,
    dailyAvailableHours: Number(dailyAvailableHours) > 0 ? Number(dailyAvailableHours) : 2
  });

  return res.status(201).json({
    message: "Signup successful",
    token: generateToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      dailyAvailableHours: user.dailyAvailableHours
    }
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  return res.json({
    message: "Login successful",
    token: generateToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      username: user.username || user.email.split("@")[0],
      email: user.email,
      dailyAvailableHours: user.dailyAvailableHours
    }
  });
};

export const getProfile = async (req, res) => {
  res.json({
    id: req.user._id,
    name: req.user.name,
    username: req.user.username || req.user.email.split("@")[0],
    email: req.user.email,
    dailyAvailableHours: req.user.dailyAvailableHours,
    points: req.user.points || 0,
    weeklyPoints: req.user.weeklyPoints || 0,
    friendRequests: req.user.friendRequests || []
  });
};

export const updateDailyAvailability = async (req, res) => {
  const { dailyAvailableHours } = req.body;

  if (!dailyAvailableHours || Number(dailyAvailableHours) <= 0) {
    return res.status(400).json({ message: "dailyAvailableHours must be greater than 0" });
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { dailyAvailableHours: Number(dailyAvailableHours) },
    { new: true }
  );

  res.json({
    message: "Daily availability updated",
    user: {
      id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      dailyAvailableHours: updatedUser.dailyAvailableHours
    }
  });
};
