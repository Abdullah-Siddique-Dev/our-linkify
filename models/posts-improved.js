import mongoose from 'mongoose';

// ==========================================
// 📝 POST MODEL SCHEMA
// ==========================================
// This defines the structure of a Post in the database

const postSchema = new mongoose.Schema({
  
  // WHO created this post
  user: {
    type: mongoose.Schema.Types.ObjectId,  // Reference to User model
    ref: "User",                           // Links to User collection
    required: true                         // Must have an owner
  },
  
  // MEDIA files (images/videos)
  media: [{
    name: {
      type: String,
      required: true
    },
    mediaType: {
      type: String,
      enum: ["image", "video"],  // Only allow these two values
      required: true
    }
  }],
  
  // POST caption/description
  caption: {
    type: String,
    maxlength: 2200  // Instagram limit is 2200 characters
  },
  
  // LIKES - Array of user IDs who liked this post
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],
  
  // COMMENTS - Nested array of comments
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    text: {
      type: String,
      required: true,
      maxlength: 500
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // TAGS/HASHTAGS - Array of strings
  tags: [{
    type: String,
    lowercase: true  // Convert to lowercase automatically
  }],
  
  // LOCATION - Where the post was made
  location: {
    type: String
  }
  
}, {
  timestamps: true  // Automatically adds createdAt and updatedAt
});

// ==========================================
// INDEXES for better query performance
// ==========================================

// Speed up queries for user's posts
postSchema.index({ user: 1, createdAt: -1 });

// Speed up queries by tags
postSchema.index({ tags: 1 });

// ==========================================
// VIRTUAL FIELDS (computed properties)
// ==========================================

// Get like count without counting array every time
postSchema.virtual('likesCount').get(function() {
  return this.likes.length;
});

// Get comment count
postSchema.virtual('commentsCount').get(function() {
  return this.comments.length;
});

// Make virtual fields visible in JSON responses
postSchema.set('toJSON', { virtuals: true });
postSchema.set('toObject', { virtuals: true });

// ==========================================
// CREATE MODEL
// ==========================================

const Post = mongoose.model('Post', postSchema);  // ✅ Fixed: was 'User'

export default Post;
