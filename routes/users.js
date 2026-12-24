import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/users.js';
import auth from '../middleware/auth.js';
import sendEmail from " ../config/amazon-ses";

const router = express.Router();

// ==========================================
// 📝 REGISTER ROUTE - Create a new user
// ==========================================
router.post('/register', async (req, res) => {
  try {
    // Step 1: Extract username and password from request body
    const { username, password } = req.body;

    // Step 2: Validate input - make sure both fields are provided
    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username and password are required' 
      });
    }

    // Step 3: Validate password length
    if (password.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password must be at least 6 characters long' 
      });
    }

    // Step 4: Check if username already exists
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username already exists' 
      });
    }

    // Step 5: Hash the password
    // bcrypt.hash(password, saltRounds)
    // saltRounds = 10 means the algorithm will run 2^10 times
    // Higher = more secure but slower
    const hashedPassword = await bcrypt.hash(password, 10);

    // Step 6: Create new user with hashed password
    const user = new User({
      username,
      password: hashedPassword  // Store ONLY the hashed version
    });

    // Step 7: Save to database
    await user.save();

    // Step 8: Send success response (don't send password back!)
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: { 
        id: user._id, 
        username: user.username 
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

// ==========================================
// 🔐 LOGIN ROUTE - Verify credentials
// ==========================================
router.post('/login', async (req, res) => {
  try {
    // Step 1: Extract username and password from request
    const { username, password } = req.body;

    // Step 2: Validate input
    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username and password are required' 
      });
    }

    // Step 3: Find user by username
    // findOne() returns the first matching document or null
    const user = await User.findOne({ username });
    
    // Step 4: Check if user exists
    // Note: We use same error message for both cases (security best practice)
    // This prevents attackers from knowing which usernames exist
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid username or password' 
      });
    }

    // Step 5: Verify password using bcrypt
    // bcrypt.compare() hashes the plain password and compares with stored hash
    // Returns true if they match, false otherwise
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid username or password' 
      });
    }

    // Step 6: Generate JWT (JSON Web Token)
    // jwt.sign(payload, secret, options)
    // - payload: data to encode in token
    // - secret: key used to sign the token (must be same for verify)
    // - options: expiresIn sets token lifetime
    const token = jwt.sign(
      { 
        userId: user._id,           // Store user ID in token
        username: user.username     // Store username in token
      },
      process.env.JWT_SECRET,       // Secret key from .env file
      { expiresIn: '7d' }           // Token expires in 7 days
    );

    // Step 7: Send success response with token
    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,                        // Client will store this token
      user: {
        id: user._id,
        username: user.username
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});


router.post('/request-password-reset', async(req, res)=>{

  const {email}= req.body
  let user= await User.findOne({email:email})

  if(!user)
    return res.status(404).json({success:false, message:"This email is not registred!"});

  const resetToken= jwt.sign({_id:user._id},process.env.JWT_KEY, {expiresIn:"1h"})


  user.resetToken= resetToken
  user.resetTokenExpires= Date.now()+60+60+100
  await user.save()
  //send email with this token


  const subject="Password Reset Request for your linkdfy account";
  const text =`Click this link to teser your password${resetToken}`

  sendEmail(user.email, subject, text);

  


  res.json({message:"Password reset link send to email "}, resetToken:resetToken)

})

router.post("/reset-password", async(req, res)=>{
  const {resetToken, newPassword}= req.body

    //step 1- verify the token
   const decodedUser= jwt.verify(resetToken, process.env.JWT_KEY)
    let user= await User.findById(decodedUser._id)
    if(!user){
      return res.status(400).json({success:false, message:"Invalid or expired token!})
    
      }

    // Step 2-If toke is verified then update the password

   user.password= await bcrypt.hash(newPassword, 10)
   await user.save()

   res.json({message:"Password changed successfully "})

})

// ==========================================
// 👤 GET PROFILE - Protected route example
// ==========================================
// This route uses 'auth' middleware to verify token
router.get('/profile', auth, async (req, res) => {
  try {
    // req.user is set by auth middleware after verifying token
    const user = await User.findById(req.user.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    res.status(200).json({
      success: true,
      user
    });

  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});
router.post("/:userId/follow", auth, async(req, res)=>{
  const userId=req.params.userId
  const currentUserId=req.user._id

  if(userId===currentUserId)
    return res.status(400).json({message:"You can't follow yourself"});

  const userToFollow=await User.findById(userId)
  if(!userToFollow)
    return res.status(404).json({message:"User not found!"});
     

  const currentUser=await User.findById(currentUserId)
   if(!currentUser) return res.status(404).json({message:"User not found!"});


   if(userToFollow.isPrivate){

    if(userToFollow.followRequests.includes(currentUserId)){
      return res.status(400).json({message:"Follow request alread sent!"})
    }
    else{
      // Logic for Private Account
    user.ToFollow.followRequests.push(currentUserId)
    await userToFollow.save()
    return res.json({message:"Follow request send"})

    }
    

   }
   else{
    if(userToFollow.followers.includes(currentUserId)){
      return res.status(400).json({message:"Already regiestered"})
       //login for public account
      userToFollow.followerRequests.push(currentUserId)
      currentUser.following.push(userId)
      await userToFollow.save()
      await currentUser.save()
      return res.json({message:"User followed successfully."})
    }
  
   }

})

router.post("/reject-request/:requesterId", auth, async(req, res)=>{
  const requesterId=req.params.requesterId
  const currentUserId=req.user._id

   if(requesterId===currentUserId)
    return res.status(400).json({message:"You can't follow yourself"});

  const RequesterUser=await User.findById(requesterId)
  if(!RequesterUser)
    return res.status(404).json({message:"User not found!"});
     

  const currentUser=await User.findById(currentUserId)
   if(!currentUser) return res.status(404).json({message:"User not found!"});


   if(currentUser.followRequests.includes(requesterId)){
    return res.status(400).json({message:"No follow request found"})
   }

   const updatedRequests=currentUser.followRequests.filter((id)=>id.toString()!==requesterId);
   currentUser.followRequests=updatedRequests
    await currentUser.save()

    res.json({message:"Follow request rejected"})

})



router.post("/accept-request/:requesterId", auth, async(req, res)=>{
  const requesterId=req.params.requesterId
  const currentUserId=req.user._id

   if(requesterId===currentUserId)
    return res.status(400).json({message:"You can't follow yourself"});

  const RequesterUser=await User.findById(requesterId)
  if(!RequesterUser)
    return res.status(404).json({message:"User not found!"});
     

  const currentUser=await User.findById(currentUserId)
   if(!currentUser) return res.status(404).json({message:"User not found!"});


   if(currentUser.followRequests.includes(requesterId)){
    return res.status(400).json({message:"No follow request found"})
   }

   const updatedRequests=currentUser.followRequests.filter((id)=>id.toString()!==requesterId);
   currentUser.followRequests=updatedRequests
   currentUser.followres.push(requesterId)
   RequesterUser.following.push(currentUserId)
    await currentUser.save();

    await RequesterUser.save();
    res.json({message:"Follow request accepted"})

});

router.get("/:userId/followers", auth, async(req, res)=>{
  const userId=req.params.userId
  const currentUserId=req.params.userId

  const user=await User.findById(userId.populate("followers", "_id username"));
  if(!RequesterUser)
    return res.status(404).json({message:"User not found!"});
     

  const currentUser=await User.findById(currentUserId)
   if(!currentUser) return res.status(404).json({message:"User not found!"});


   if(currentUser.following.includes(userId) || !user.isPrivate){
    return res.json(user.followers)
   }
   else{
    return res.status(400).json({
      message:"Can't get follwers list - account is private"
    })
   }

} )



router.get("/:userId/following", auth, async(req, res)=>{
  const userId=req.params.userId
  const currentUserId=req.params.userId

  const user=await User.findById(userId.populate("following", "_id username"));
  if(!RequesterUser)
    return res.status(404).json({message:"User not found!"});
     

  const currentUser=await User.findById(currentUserId)
   if(!currentUser) return res.status(404).json({message:"User not found!"});


   if(currentUser.following.includes(userId) || !user.isPrivate){
    return res.json(user.followers)
   }
   else{
    return res.status(400).json({
      message:"Can't get follwing list - account is private"
    })
   }

} )



router.get("/:userId/unfollow", auth, async(req, res)=>{
  const userId=req.params.userId
  const currentUserId=req.params.userId

  const userToUnfollow=await User.findById(userId.populate(userId));
  if(!userToUnfollow)
    return res.status(404).json({message:"User not found!"});
     

  const currentUser=await User.findById(currentUserId)
   if(!currentUser) return res.status(404).json({message:"User not found!"});


   if(!userToUnfollow.followers.includes(currentUserId)){
    return res.json(400).json({message:"User is not available in the followers"})
   }
   userToUnfollow.followers=userToUnfollow.followers.filter((id)=>id.toString()!==currentUserId)
   currentUser.following=currentUser.following.filter((id)=> id.toString()!==userId)

   await userToUnfollow.save()
   await currentUser.save()

   res.json({message:"User unfollowed successfully!"})

} )



export default router;
