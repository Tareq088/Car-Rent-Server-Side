require('dotenv').config()
const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion,ObjectId } = require('mongodb');
const app = express();
              // firebase er servie account theke
const admin = require("firebase-admin");
const serviceAccount = require("./firebase-adminsdk.json");
const port = process.env.PORT || 3000;
        //middleware
app.use(cors());
app.use(express.json());
        //mongo db er coder copy,paste
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.taikvqz.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});
              // firebase er servie account theke
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});
              // verify firebase token
const verifyFbTokenOnly = async(req,res,next)=>{
  const authHeader = req.headers?.authorization;
   if(!authHeader || !authHeader.startsWith("Bearer")){
    return res.status(401).send({message: "Unauthorized access"})
  }
  next();
}
const verifyFirebaseToken = async(req,res,next) =>{
  const authHeader = req.headers?.authorization;
  if(!authHeader || !authHeader.startsWith("Bearer")){
    return res.status(401).send({message: "Unauthorized access"})
  }
  const token = authHeader.split(" ")[1];
  // console.log(token)
  try{
    const decoded = await admin.auth().verifyIdToken(token);
    console.log("decoded:", decoded);
    req.tokenEmail = decoded?.email;
    next();
  }
  catch(error){
    // decode korte na parle, ot token ta valid kina
    return res.status(401).send({message: "Unauthorized Access"})
  }
}
                  // email verify niche bar bar na kore 1 jaigate korlam middleware hisebe
const verifyTokenEmail = async(req,res,next)=>{
  if(req.tokenEmail != req.query.email){
    return res.status(403).send({message:"Forbidden Access"})
  }
  next();
}
async function run() {
  try {
    const carsCollection = client.db("carsDB").collection("cars");
    const bookingsCollection = client.db("carsDB").collection("bookings");
                  //cars data
              //insert (post) (add car)
    app.post("/cars", async(req,res)=>{
      const car=req.body;
      // console.log("token here",req.headers.authorization)
      console.log(car);
      const result = await carsCollection.insertOne(car);
      res.send(result)
    })
            // get all cars only (my cars page e)
    app.get("/cars",verifyFirebaseToken, verifyTokenEmail, async(req,res)=>{
      const {email} = req.query;
      // console.log(email);
      // console.log("req header",req.headers.authorization)
      // let query = {email: email};
                      //common jinis tai upore likhbo middleware hisebe
                // user er email and token email na mille error dibe
      // if(email != req.tokenEmail){
      //   return res.status(403).send({message:"Forbidden Access"})
      // }
  
      let query = {};
      if(email) query = {email: email};
                //sorting
      let sortOrder = 1;
      // console.log(req.query.sort)
      if(req.query.sort == "des"){
        sortOrder = -1;
      }
      if(req.query.sort == "asc"){
        sortOrder = 1;
      }
      const result = await carsCollection.find(query).sort({Daily_Rent: sortOrder}).toArray();
      res.send(result);
    })
            // get recent 6 cars (home page e)
    app.get("/recent-cars", async(req,res)=>{
      const result = await carsCollection.find().sort({add_Time: -1}).limit(8).toArray();
      res.send(result);
    })
      
                // get available cars only (available,location,model, price low to high, price hight to low)
    app.get("/available-cars", async(req,res)=>{
      // const {searchParams} = req.query;
      // console.log(searchParams);
      let sortOrder = 1;
      // console.log(req.query.sort)
      if(req.query.sort == "des"){
        sortOrder = -1;
      }
      if(req.query.sort == "asc"){
        sortOrder = 1;
      }
      let filter = {availability: "Yes"};
      if(req.query.searchParams){
          filter = {
          availability: "Yes",
          $or:[
            {model_no:{$regex:req.query.searchParams, $options:"i"}},
            {location:{$regex:req.query.searchParams, $options:"i"}}
          ]
      };
      }
                        // ekta diye filter kora
      // if(req.query.searchParams){
      //   filter.model_no = {$regex:req.query.searchParams, $options:"i"};
      // }
      // console.log("sortOreder", sortOrder)
      const result = await carsCollection.find(filter).sort({Daily_Rent: sortOrder}) .toArray();
      res.send(result);
    })
                // book confirm korle booking_count er value 1 kore increment hbe
    app.patch("/available-cars/:id/increment", async(req,res)=>{
      const {id} = req.params;
      const query = {_id: new ObjectId(id)};
      const updateDoc = {
        $inc: {booking_Count : 1}
      };
      const options = {upsert:true} ;
      const result = await carsCollection.updateOne(query,updateDoc,options);
      res.send(result)
    })
            // car-details (by id)
    app.get("/carDetail/:id",verifyFbTokenOnly, async(req,res)=>{
      const id = req.params.id;
      // console.log(req.headers.authorization)
      const query= {_id: new ObjectId(id)};
      const result = await carsCollection.findOne(query);
      res.send(result);
    })
                  // patch diye data update korbo
    app.patch("/cars/:id", async(req,res)=>{
      const {id} = req.params;
      const query = {_id: new ObjectId(id)};
      const updateCarData = req.body;
      const {model_no, Daily_Rent, availability, registration_no, features, description, photo, location} =  updateCarData || {};
      const updateDoc ={
        $set: {model_no, Daily_Rent, availability, registration_no, features, description, photo, location}
      }
      const options = {upsert: true};
      const result = await carsCollection.updateOne(query, updateDoc, options);
      res.send(result);
    })
              //delete kora
    app.delete("/cars/:id", async(req,res)=>{
      const id = req.params.id;
      // console.log("deletedid",id)
      const query = {_id: new ObjectId(id)};
      const result= await carsCollection.deleteOne(query);
      res.send(result)
    })
                //booking er info
    app.post("/bookings", async(req,res)=>{
      const bookingInfo = req.body;
      console.log(bookingInfo)
      const result = await bookingsCollection.insertOne(bookingInfo);
      res.send(result)
    })
              //booking data get (user er email)
    app.get("/bookings", verifyFirebaseToken,verifyTokenEmail, async(req,res)=>{
     const {email} = req.query;
      // console.log(email)
                  //common jinis tai upore likhbo middleware hisebe
                // user er email and token email na mille error dibe
      // if(email != req.tokenEmail){
      //   return res.status(403).send({message:"Forbidden Access"})
      // }
      // let query = {email: email};
      let query = {};
      if(email) query = {applicant: email};
      const result = await bookingsCollection.find(query).toArray();
          //bookingsCollection er Booking_Id = carsCollection er _id
              // const {Daily_Rent, availability, description,location,totalCost
              //                                     features, model_no, photo, registration_no} =  updatedCarData || {};
      for (const booking of result){
        const Booking_Id = booking.Booking_Id;
        const carQuery = {_id: new ObjectId(Booking_Id)};
        const car = await carsCollection.findOne(carQuery);
        booking.Daily_Rent = car.Daily_Rent;
        booking.model_no = car.model_no;
        booking.availability = car.availability;
      }
      res.send(result);
    })
            // patch kore status change korbo
    app.patch("/bookings/:id", async(req,res)=>{
      const id = req.params.id;
      const filter = {_id: new ObjectId(id)};
      const options = {upsert:true};
      //const statusChange = req.body.status;
      //const updateDoc = {$set:{status:statusChange}}
      // req.body te {status: "Cancel"} othoba {start_Date:startDate, end_Date:endDate, totalCost} asbe.
      const updateData = req.body;
      const updateDoc = {
        $set: updateData
      };
      const result = await bookingsCollection.updateOne(filter, updateDoc, options);
      res.send(result)
    })

    // Send a ping to confirm a successful connection
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
 
  }
}
run().catch(console.dir);
app.get("/", (req,res)=>{
        // server e show kore
    res.send("car server is running")
})
app.listen(port, ()=>{
    // cmd te show kore
    console.log("car server is running on port:", port)
})
