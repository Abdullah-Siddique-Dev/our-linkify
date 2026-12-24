 import mongoose from 'mongoose';
 
 
 const postSchema = new mongoose.Schema({
    user:{type: mongoose.Schema.Types.ObjectId, ref:"User", required:true},
    media:[
        {
            name:{type:String, required:true},
            mediaType:{type:String, enum:["image", "video"], required:true}
        }
    ],
    caption:{type: String, },
    likes:[{type: mongoose.Schema.Types.ObjectId, ref:"User"}],
    tags:[{type:String}],
    location:{type:String},
  }, {
    timestamps:true
    
 });


 
 // Create the Model from Schema
 // Model = JavaScript class that interacts with the database
 const Post = mongoose.model('User', postSchema);
 
 // Export so we can use it in other files
 export default Post;
 