# 📸 Posts API - Simple Explanation

This is like **Instagram's post system**. Users can create posts, like them, comment on them, and view feeds.

---

## 🎯 **What Each Route Does (Simple English)**

### **1. Create Post (Upload Photos/Videos)**
```
POST /api/posts
```

**What it does:** Upload a new post with pictures or videos

**Example:**
- You take a photo 📸
- Add caption: "Beautiful sunset! 🌅"
- Add tags: #sunset #beach
- Add location: "Miami Beach"
- Click "Post" → Saved to database!

**How it works:**
1. User sends photo files + caption + tags
2. Server saves files
3. Server creates post in database
4. Server responds: "Post uploaded!"

---

### **2. Get My Posts**
```
GET /api/posts/myposts?page=1&limit=10
```

**What it does:** Show all YOUR posts (your profile page)

**Example:**
- You click "My Profile"
- It shows your first 10 posts
- Click "Load More" → Shows next 10 posts

**How it works:**
1. Find all posts where `user = your_id`
2. Show 10 at a time (pagination)
3. Sort by newest first

---

### **3. Get Feed (Posts from People You Follow)**
```
GET /api/posts/following?page=1&limit=10
```

**What it does:** Show posts from people you follow (home feed)

**Example:**
- You follow: Alice, Bob, Charlie
- Feed shows: Alice's posts + Bob's posts + Charlie's posts
- Sorted by newest first

**How it works:**
1. Get list of people you follow
2. Find all their posts
3. Mix them together
4. Sort by newest first
5. Show 10 at a time

---

### **4. Like/Unlike Post**
```
PATCH /api/posts/:postId/like
```

**What it does:** Click heart button to like (or unlike) a post

**Example:**
- You see a cool post
- Click ❤️ → Post is liked
- Click ❤️ again → Post is unliked (toggle)

**How it works:**
1. Check: Did you already like this post?
2. If YES → Remove your like (unlike)
3. If NO → Add your like
4. Update like count

---

### **5. Add Comment**
```
POST /api/posts/:postId/comments
```

**What it does:** Write a comment on a post

**Example:**
- You see a post
- Type: "Great photo! 👍"
- Click "Post Comment"
- Comment appears under the post

**How it works:**
1. Get comment text
2. Add to post's comments array
3. Save to database
4. Show comment on post

---

### **6. Delete Post**
```
DELETE /api/posts/:postId
```

**What it does:** Delete your own post

**Example:**
- You posted something by mistake
- Click "Delete Post"
- Post is removed forever

**How it works:**
1. Check: Is this YOUR post?
2. If YES → Delete it
3. If NO → Error: "You can only delete your own posts"

---

## 🔑 **Important Concepts Explained Simply**

### **1. Pagination (Showing Results in Pages)**

**Problem:** You have 1000 posts. Can't show all at once!

**Solution:** Show 10 at a time (pages)

```
Page 1: Posts 1-10
Page 2: Posts 11-20
Page 3: Posts 21-30
...
```

**Code:**
```javascript
page = 2        // Which page
limit = 10      // How many per page
skip = (2-1) * 10 = 10  // Skip first 10 posts

// Result: Show posts 11-20
```

---

### **2. The $push Operator (Adding to Arrays)**

**Think of it like a shopping list:**

```javascript
// Your list
shoppingList = ["milk", "bread"]

// Add new item
{ $push: { shoppingList: "eggs" } }

// New list
shoppingList = ["milk", "bread", "eggs"]
```

**In our code:**
```javascript
// Post has comments array
post.comments = [comment1, comment2]

// User adds new comment
{ $push: { comments: newComment } }

// Updated
post.comments = [comment1, comment2, newComment]
```

---

### **3. The $pull Operator (Removing from Arrays)**

**Like crossing off shopping list:**

```javascript
// Your list
shoppingList = ["milk", "bread", "eggs"]

// Remove item
{ $pull: { shoppingList: "bread" } }

// New list
shoppingList = ["milk", "eggs"]
```

**In our code (Unlike):**
```javascript
// Post likes
post.likes = ["user1", "user2", "user3"]

// User2 unlikes
{ $pull: { likes: "user2" } }

// Updated
post.likes = ["user1", "user3"]
```

---

### **4. populate() - Getting Related Data**

**Without populate:**
```javascript
{
  _id: "post123",
  user: "user456",  // Just the ID
  caption: "Hello"
}
```

**With populate:**
```javascript
{
  _id: "post123",
  user: {
    _id: "user456",
    username: "john",
    profilePic: "pic.jpg"
  },
  caption: "Hello"
}
```

**Why?** To show username and profile picture, not just ID!

---

### **5. Cursor Pagination vs Page Pagination**

#### **Page Pagination (Simple)**
```
?page=1&limit=10  → Posts 1-10
?page=2&limit=10  → Posts 11-20
```

**Problem:** If new post added while you're browsing, you might see duplicates!

#### **Cursor Pagination (Better for Feeds)**
```
?cursor=2024-01-15T10:00:00Z  → Get posts older than this time
```

**How it works:**
1. Load first 10 posts
2. Remember timestamp of last post
3. Next request: "Get posts older than that timestamp"
4. No duplicates even if new posts added!

---

## 📊 **Data Flow Example**

### **Scenario: User likes a post**

```
1. USER CLICKS ❤️
   ↓
   
2. FRONTEND SENDS REQUEST
   PATCH /api/posts/abc123/like
   Headers: { Authorization: "Bearer token..." }
   ↓
   
3. AUTH MIDDLEWARE
   - Checks token
   - Valid? → Continue
   - Invalid? → Error: "Login required"
   ↓
   
4. ROUTE HANDLER
   - Get postId: "abc123"
   - Get userId: "user456" (from token)
   ↓
   
5. CHECK IF ALREADY LIKED
   post.likes = ["user123", "user789"]
   Does it include "user456"? → NO
   ↓
   
6. ADD LIKE
   Update: { $addToSet: { likes: "user456" } }
   New likes: ["user123", "user789", "user456"]
   ↓
   
7. RESPONSE
   {
     success: true,
     message: "Post liked",
     likesCount: 3,
     isLiked: true
   }
   ↓
   
8. FRONTEND UPDATES
   - Heart turns red ❤️
   - Like count shows "3"
```

---

## 🐛 **Bugs Fixed in Improved Version**

### **Original Code → Fixed Code**

1. **Undefined variable:**
   ```javascript
   // ❌ Original
   name: filename
   
   // ✅ Fixed
   name: file.filename
   ```

2. **Missing field:**
   ```javascript
   // ❌ Original
   const newPost = new Post({
     user: req.user._id,
     caption,
     tags
     // media is missing!
   })
   
   // ✅ Fixed
   const newPost = new Post({
     user: req.user._id,
     caption,
     tags,
     media: media  // Added!
   })
   ```

3. **Syntax error:**
   ```javascript
   // ❌ Original
   return res.status(201).json({message:"Success"}, post:newPost)
   
   // ✅ Fixed
   return res.status(201).json({message:"Success", post:newPost})
   ```

4. **Wrong method name:**
   ```javascript
   // ❌ Original
   User.findbyId(id)
   
   // ✅ Fixed
   User.findById(id)  // Capital 'I'
   ```

5. **Wrong route parameter:**
   ```javascript
   // ❌ Original
   router.patch("/:posts", ...)
   
   // ✅ Fixed
   router.patch("/:postId/like", ...)
   ```

6. **Wrong model name:**
   ```javascript
   // ❌ Original in model file
   mongoose.model('User', postSchema)
   
   // ✅ Fixed
   mongoose.model('Post', postSchema)
   ```

---

## ✅ **Quick Reference**

### **MongoDB Query Methods**

```javascript
// FIND
Post.find({ user: userId })          // Find all matching
Post.findOne({ _id: postId })        // Find first match
Post.findById(postId)                // Find by ID

// CREATE
const post = new Post({ ... })
await post.save()

// UPDATE
Post.findByIdAndUpdate(id, update, { new: true })

// DELETE
Post.findByIdAndDelete(id)

// COUNT
Post.countDocuments({ user: userId })

// PAGINATION
.skip(10)      // Skip first 10
.limit(5)      // Return only 5

// SORTING
.sort({ createdAt: -1 })  // Newest first
.sort({ likes: -1 })      // Most likes first

// POPULATE (JOIN)
.populate("user", "username profilePic")
```

### **Array Operators**

```javascript
// ADD
{ $push: { likes: userId } }         // Add to array
{ $addToSet: { likes: userId } }     // Add if not exists

// REMOVE
{ $pull: { likes: userId } }         // Remove from array

// CHECK
array.includes(item)                 // Is item in array?
array.length                         // How many items?
```

---

## 🎓 **What You Learned**

1. ✅ How to upload files (photos/videos) with Multer
2. ✅ How pagination works (page-based and cursor-based)
3. ✅ How to work with MongoDB arrays ($push, $pull, $addToSet)
4. ✅ How to implement like/unlike functionality
5. ✅ How to add comments to posts
6. ✅ How to build a social media feed
7. ✅ How populate() works (getting related data)
8. ✅ How to handle errors properly

---

## 🚀 **Next Steps**

Want to add more features?

1. **Reply to comments** (nested comments)
2. **Tag users** in posts (@username)
3. **Save/bookmark** posts
4. **Share** posts
5. **Report** inappropriate posts
6. **Search** posts by tags
7. **Filter** feed (photos only, videos only)

Let me know what you want to learn next! 😊
