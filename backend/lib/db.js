import mongoose  from "mongoose";

export const connectDB = async (req,res)=>{
    try{
        await mongoose.connect(process.env.MONGO_URI)
        console.log("conneted")
    }
    catch(error){
        console.log("error ", error.message);   
    }
}