import express from "express";
import Post from "../models/posts.js";
const router = express.Router();
import User from "../models/users.js"


//multer
router.post("/", auth , postUpload.array("media",10), async(req, res)=>{

    if(!req.files|| req.files.length==0){
        return res.status(400).json({
            message:"At least one media file is required"
        })
    }

    const {caption, tags, location} = req.body 
    const media = req.files.map(file=>{
        return {name:filename,
            mediaType:file.mimetype.startsWith("image")?"image":"video"
        }
    })
    const newPost = new Post({
        user:req.user._id,
        caption,
        tags,
        location
    })

    await newPost.save()

    return res.status(201).json({message:"Post uploaded successfully "}, post:newPost)
    
})

router.get("/myposts", auth, async(req, res)=>{

    let {page= 1, limit=10}= req.query
    page = parseInt(page)
    limit=parseInt(limit)

    const posts = await Post.find({user:req.user._id}).skip((page -1) * limit).limit(limit).lean()


    const hasNextPage= posts.length === limit? true : false 
    res.json({posts, page, limit, hasNextPage});

});

router.get("/following", auth, async (req, res)=>{

    let {limit=10, page=1, cursor }= req.query
    page=parseInt(page)
    limit = parseInt(limit);
    const user= await User.findbyId(req.user._id).select("following")

    let query ={user:{$in:user.following}}
    if(cursor){
    query.createdAt = {$lt: new Date(cursor)}
    }

    const posts = await Post.find(query)
    .populate("user", "_id username profileName")
    .sort({createdAt: - 1})
    .skip((page -1) * limit)
    .limit(limit)
    .lean();


    const nextCursor = posts.length> 0? posts[posts.length - 1].createdAt: null

     const hasNextPage= posts.length === limit? true : false ;

    res.json({posts, nextCursor, hasNextPage});

})
export default router;