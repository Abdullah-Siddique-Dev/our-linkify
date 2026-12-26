import mongoose from 'mongoose';

// ==========================================
// 📝 POST MODEL - Like Instagram Post
// ==========================================

const postSchema = new mongoose.Schema({
  
  // WHO created this post
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  
  // MEDIA files (photos/videos)
  media: [{
    name: { type: String, required: true },
    mediaType: { 
      type: String, 
      enum: ["image", "video"], 
      required: true 
    }
  }],
  
  // POST text
  caption: {
    type: String,
    maxlength: 2200
  },
  
  // WHO liked this post
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],
  
  // COMMENTS on this post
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
  
  // HASHTAGS
  tags: [{
    type: String,
    lowercase: true
  }],
  
  // WHERE posted
  location: {
    type: String
  }
  
}, {
  timestamps: true  // Auto-add createdAt and updatedAt
});

// Indexes for faster queries
postSchema.index({ user: 1, createdAt: -1 });
postSchema.index({ tags: 1 });

// Virtual fields (computed)
postSchema.virtual('likesCount').get(function() {
  return this.likes.length;
});

postSchema.virtual('commentsCount').get(function() {
  return this.comments.length;
});

// Make virtuals visible in JSON
postSchema.set('toJSON', { virtuals: true });
postSchema.set('toObject', { virtuals: true });

const Post = mongoose.model('Post', postSchema);  // ✅ Fixed: was 'User'

export default Post;goose.Schema.Types.ObjectId, ref:"User"}],
    tags:[{type:String}],
    location:{type:String},
    comments:[commentSchema],
  }, {
    timestamps:true
    
 });


 
 // Create the Model from Schema
 // Model = JavaScript class that interacts with the database
 const Post = mongoose.model('User', postSchema);

 router.post("/:postId/comments", auth, async(req, res)=>{


    const postId=req.params.postId
    const userId=req.user._id
    const text=req.body.text

    if(!text)
        return res.status(400).json({message:"Comment text is required!"});

    const newComment ={
        user:userId,
        text:text,

    }
    const post = await Post.findByIdAndUpdate(postId, {$push:{comments:newComment}}, {new:true});

    res.status(201).json({message:"Comment added successfully", comment:post.comments[post.comments.length -1]});


 });

 router.post("/postId/comments/:commentId/replies", auth, async(req, res)=>{


    const postId=req.params.postId
    const userId=req.user._id
    const text=req.body.text

    if(!text)
        return res.status(400).json({message:"Comment text is required!"});

    const newComment ={
        user:userId,
        text:text,

    }
    const post = await Post.findByIdAndUpdate(postId, {$push:{comments:newComment}}, {new:true});

    res.status(201).json({message:"Comment added successfully", comment:post.comments[post.comments.length -1]});


 });

 
 // Export so we can use it in other files
 export default Post;
 