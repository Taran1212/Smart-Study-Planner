import User from "../models/User.js";

export const searchUsers = async (req, res) => {
  const { username } = req.query;
  
  if (!username) {
    return res.status(400).json({ message: "Username query is required" });
  }

  const users = await User.find({
    username: { $regex: username, $options: "i" },
    _id: { $ne: req.user._id }
  }).select("name username points weeklyPoints");

  res.json(users);
};

export const sendFriendRequest = async (req, res) => {
  const { targetUsername } = req.body;

  if (!targetUsername) {
    return res.status(400).json({ message: "Target username is required" });
  }

  const targetUser = await User.findOne({ username: targetUsername.toLowerCase() });

  if (!targetUser) {
    return res.status(404).json({ message: "User not found" });
  }

  if (String(targetUser._id) === String(req.user._id)) {
    return res.status(400).json({ message: "You cannot add yourself" });
  }

  if (req.user.friends.includes(targetUser._id)) {
    return res.status(400).json({ message: "Already friends" });
  }

  const existingRequest = targetUser.friendRequests.find(
    (req) => String(req.from) === String(req.user._id)
  );

  if (existingRequest) {
    return res.status(400).json({ message: "Friend request already sent" });
  }

  targetUser.friendRequests.push({ from: req.user._id });
  await targetUser.save();

  res.json({ message: "Friend request sent successfully" });
};

export const acceptFriendRequest = async (req, res) => {
  const { requestId } = req.body;

  if (!requestId) {
    return res.status(400).json({ message: "Request ID is required" });
  }

  const user = await User.findById(req.user._id);
  const requestIndex = user.friendRequests.findIndex(
    (req) => String(req._id) === String(requestId)
  );

  if (requestIndex === -1) {
    return res.status(404).json({ message: "Friend request not found" });
  }

  const fromUserId = user.friendRequests[requestIndex].from;
  const fromUser = await User.findById(fromUserId);

  if (!fromUser) {
    return res.status(404).json({ message: "User who sent request no longer exists" });
  }

  // Add to friends lists
  user.friends.push(fromUserId);
  fromUser.friends.push(user._id);

  // Remove request
  user.friendRequests.splice(requestIndex, 1);

  await user.save();
  await fromUser.save();

  res.json({ message: "Friend request accepted" });
};

export const getLeaderboard = async (req, res) => {
  const leaderboard = await User.find({})
    .sort({ weeklyPoints: -1 })
    .limit(10)
    .select("name username weeklyPoints points");

  res.json(leaderboard);
};

export const getFriendRequests = async (req, res) => {
  const user = await User.findById(req.user._id).populate("friendRequests.from", "name username");
  res.json(user.friendRequests);
};
