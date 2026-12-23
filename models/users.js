import mongoose from 'mongoose';

// ==========================================
// 👤 USER MODEL
// ==========================================
// Define the User Schema
// Schema = blueprint for how our data should look in MongoDB

const userSchema = new mongoose.Schema({
  username: {
    type: String,           // Data type must be string
    required: true,         // This field is mandatory
    unique: true,           // No two users can have same username
    trim: true,             // Remove whitespace from beginning/end
    minlength: 3,           // Minimum 3 characters
    maxlength: 30           // Maximum 30 characters
  },
  password: {
    type: String,
    required: true,
    minlength: 6            // Minimum 6 characters for security
  },
  follower:[{type:mongoose.Schema.Types.ObjectId,
    ref:"User"
  },],
   following:[{type:mongoose.Schema.Types.ObjectId,
    ref:"User"
  },],
   followerRequests:[{type:mongoose.Schema.Types.ObjectId,
    ref:"User"
  },]
}, {
  timestamps: true          // Automatically adds createdAt and updatedAt fields
});

// Create the Model from Schema
// Model = JavaScript class that interacts with the database
const User = mongoose.model('User', userSchema);

// Export so we can use it in other files
export default User;
