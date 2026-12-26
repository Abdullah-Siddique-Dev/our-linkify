import express from "express";
import Post from "../models/posts.js";
import User from "../models/users.js";
import auth from "../middleware/auth.js";
import { postUpload } from "../middleware/upload.js"; // Assuming multer config exists

const router = express.Router();

// ==========================================
// 📸 CREATE POST - Upload photos/videos
// ==========================================
// Route: POST /api/posts
// Purpose: Create a new post with images/videos
// Auth: Required (must be logged in)

router.post("/", auth, postUpload.array("media", 10), async (req, res) => {
  try {
    // Step 1: Check if files were uploaded
    // req.files comes from multer middleware
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one media file (image/video) is required"
      });
    }

    // Step 2: Extract post data from request body
    const { caption, tags, location } = req.body;

    // Step 3: Process uploaded files
    // Convert each file to our media format
    const media = req.files.map(file => {
      return {
        name: file.filename,  // ✅ Fixed: was "filename" (undefined variable)
        // Check if file is image or video based on MIME type
        // image/jpeg → "image"
        // video/mp4 → "video"
        mediaType: file.mimetype.startsWith("image") ? "image" : "video"
      };
    });

    // Step 4: Create new post object
    const newPost = new Post({
      user: req.user._id,     // Who created this post (from auth middleware)
      media: media,           // ✅ Fixed: was missing!
      caption: caption,       // Post text/description
      tags: tags,             // Array of hashtags
      location: location      // Where the post was made
    });

    // Step 5: Save to database
    await newPost.save();

    // Step 6: Send success response
    return res.status(201).json({
      success: true,
      message: "Post uploaded successfully",
      post: newPost  // ✅ Fixed: syntax error in original
    });

  } catch (error) {
    console.error("Create post error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create post"
    });
  }
});

// ==========================================
// 📱 GET MY POSTS - View all my posts
// ==========================================
// Route: GET /api/posts/myposts?page=1&limit=10
// Purpose: Get posts created by logged-in user
// Auth: Required
// Pagination: Page-based (traditional pagination)

router.get("/myposts", auth, async (req, res) => {
  try {
    // Step 1: Get pagination parameters from query string
    // Example: /myposts?page=2&limit=20
    // Default: page=1, limit=10
    let { page = 1, limit = 10 } = req.query;

    // Step 2: Convert strings to numbers
    // Query parameters are always strings: "1" → 1
    page = parseInt(page);
    limit = parseInt(limit);

    // Step 3: Validate pagination values
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 10; // Max 100 per page

    // Step 4: Calculate how many posts to skip
    // Page 1: skip 0 posts (show 1-10)
    // Page 2: skip 10 posts (show 11-20)
    // Page 3: skip 20 posts (show 21-30)
    const skip = (page - 1) * limit;

    // Step 5: Query database
    const posts = await Post.find({ user: req.user._id }) // Find MY posts only
      .skip(skip)                 // Skip previous pages
      .limit(limit)               // Return only 'limit' number of posts
      .sort({ createdAt: -1 })    // ✅ Added: Newest first
      .populate("user", "username profileName") // ✅ Added: Get user details
      .lean();                    // Return plain JavaScript objects (faster)

    // Step 6: Check if there are more pages
    // If we got exactly 'limit' posts, there might be more
    // If we got less than 'limit', this is the last page
    const hasNextPage = posts.length === limit;

    // Step 7: Get total count (useful for showing "Page 2 of 10")
    const totalPosts = await Post.countDocuments({ user: req.user._id });
    const totalPages = Math.ceil(totalPosts / limit);

    // Step 8: Send response
    res.status(200).json({
      success: true,
      posts: posts,
      pagination: {
        page: page,
        limit: limit,
        totalPosts: totalPosts,
        totalPages: totalPages,
        hasNextPage: hasNextPage,
        hasPreviousPage: page > 1
      }
    });

  } catch (error) {
    console.error("Get my posts error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch posts"
    });
  }
});

// ==========================================
// 🏠 GET FEED - View posts from people I follow
// ==========================================
// Route: GET /api/posts/following?page=1&limit=10&cursor=2024-01-15T10:00:00Z
// Purpose: Show posts from users I follow (social media feed)
// Auth: Required
// Pagination: Cursor-based (better for real-time feeds)

router.get("/following", auth, async (req, res) => {
  try {
    // Step 1: Get pagination parameters
    let { limit = 10, page = 1, cursor } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);

    // Validate
    if (page < 1) page = 1;
    if (limit < 1 || limit > 50) limit = 10;

    // Step 2: Get the list of users I follow
    const user = await User.findById(req.user._id).select("following"); // ✅ Fixed: was findbyId

    // Check if user exists and has following list
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Step 3: Build database query
    // Find posts where the user is in my following list
    // $in = SQL equivalent of "WHERE user IN (...)"
    let query = { user: { $in: user.following } };

    // Step 4: If cursor is provided, only get posts older than cursor
    // This prevents showing duplicate posts when new posts are added
    if (cursor) {
      query.createdAt = { $lt: new Date(cursor) };
    }

    // Step 5: Calculate skip for page-based pagination
    const skip = (page - 1) * limit;

    // Step 6: Query database
    const posts = await Post.find(query)
      .populate("user", "_id username profileName")  // Get user info
      .sort({ createdAt: -1 })                       // Newest first
      .skip(skip)                                    // Skip previous pages
      .limit(limit)                                  // Limit results
      .lean();                                       // Plain objects

    // Step 7: Generate cursor for next request
    // Cursor = timestamp of last post in current batch
    // Client sends this in next request to get older posts
    const nextCursor = posts.length > 0 
      ? posts[posts.length - 1].createdAt 
      : null;

    // Step 8: Check if more posts exist
    const hasNextPage = posts.length === limit;

    // Step 9: Send response
    res.status(200).json({
      success: true,
      posts: posts,
      pagination: {
        page: page,
        limit: limit,
        nextCursor: nextCursor,
        hasNextPage: hasNextPage
      }
    });

  } catch (error) {
    console.error("Get feed error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch feed"
    });
  }
});

// ==========================================
// ❤️ LIKE/UNLIKE POST - Toggle like on a post
// ==========================================
// Route: PATCH /api/posts/:postId/like
// Purpose: Like or unlike a post (toggle)
// Auth: Required

router.patch("/:postId/like", auth, async (req, res) => {  // ✅ Fixed: was /:posts
  try {
    // Step 1: Get post ID and user ID
    const postId = req.params.postId;
    const userId = req.user._id;

    // Step 2: Find the post
    const post = await Post.findById(postId);  // ✅ Fixed: was findbyId

    // Step 3: Check if post exists
    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    // Step 4: Check if user already liked this post
    // post.likes = ["user1", "user2", "user3"]
    // includes(userId) checks if userId is in the array
    const alreadyLiked = post.likes.includes(userId);  // ✅ Fixed: was alreadyLike

    // Step 5: Toggle like
    // If already liked → Remove like (unlike)
    // If not liked → Add like
    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      alreadyLiked 
        ? { $pull: { likes: userId } }      // Remove from array
        : { $addToSet: { likes: userId } }, // Add to array (no duplicates)
      { new: true }  // Return updated document
    );

    // Step 6: Send response
    res.status(200).json({
      success: true,
      message: alreadyLiked ? "Post unliked" : "Post liked",
      likesCount: updatedPost.likes.length,
      isLiked: !alreadyLiked
    });

  } catch (error) {
    console.error("Like/unlike error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update like"
    });
  }
});

// ==========================================
// 💬 ADD COMMENT - Add comment to a post
// ==========================================
// Route: POST /api/posts/:postId/comments
// Purpose: Add a comment to a post
// Auth: Required

router.post("/:postId/comments", auth, async (req, res) => {
  try {
    // Step 1: Get post ID and comment text
    const postId = req.params.postId;
    const userId = req.user._id;
    const { text } = req.body;

    // Step 2: Validate comment text
    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Comment text is required"
      });
    }

    // Step 3: Create comment object
    const newComment = {
      user: userId,
      text: text.trim(),
      createdAt: new Date()
    };

    // Step 4: Add comment to post
    // $push adds item to array
    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      { $push: { comments: newComment } },
      { new: true }  // Return updated document
    ).populate("comments.user", "username profileName"); // Get user details

    // Step 5: Check if post exists
    if (!updatedPost) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    // Step 6: Get the newly added comment (last item in array)
    const addedComment = updatedPost.comments[updatedPost.comments.length - 1];

    // Step 7: Send response
    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comment: addedComment,
      totalComments: updatedPost.comments.length
    });

  } catch (error) {
    console.error("Add comment error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to add comment"
    });
  }
});

// ==========================================
// 🗑️ DELETE POST - Delete your own post
// ==========================================
// Route: DELETE /api/posts/:postId
// Purpose: Delete a post (only if you're the owner)
// Auth: Required

router.delete("/:postId", auth, async (req, res) => {
  try {
    const postId = req.params.postId;
    const userId = req.user._id;

    // Step 1: Find the post
    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found"
      });
    }

    // Step 2: Check if user owns this post
    // Convert ObjectId to string for comparison
    if (post.user.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own posts"
      });
    }

    // Step 3: Delete the post
    await Post.findByIdAndDelete(postId);

    // Step 4: TODO: Delete associated media files from storage
    // (Add file deletion logic here if storing files on disk/cloud)

    res.status(200).json({
      success: true,
      message: "Post deleted successfully"
    });

  } catch (error) {
    console.error("Delete post error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete post"
    });
  }
});

export default router;
