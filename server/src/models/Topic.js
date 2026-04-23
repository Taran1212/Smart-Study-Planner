import mongoose from "mongoose";

const topicSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true
    },
    completed: {
      type: Boolean,
      default: false
    },
    priorityScore: {
      type: Number,
      required: true
    },
    learningStage: {
      type: Number,
      required: true,
      min: 1,
      max: 3
    },
    estimatedTime: {
      type: Number,
      required: true
    },
    dependsOn: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

const Topic = mongoose.model("Topic", topicSchema);

export default Topic;
