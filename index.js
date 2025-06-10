require('dotenv').config()
const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion,ObjectId } = require('mongodb');
const app = express();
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

async function run() {
  try {
    const carsCollection = client.db("carsDB").collection("cars");

              //insert (post)
    app.post("/cars", async(req,res)=>{
      const car=req.body;
      console.log(car);
      const result = await carsCollection.insertOne(car);
      res.send(result)
    })
            // get all cars only
    app.get("/cars", async(req,res)=>{
      const result = await carsCollection.find().toArray();
      res.send(result)
    })
                // get available cars only
    app.get("/available-cars", async(req,res)=>{
      const {searchParams} = req.query;
    
      console.log(searchParams);
      const filter = {availability: "Yes"};
        if(req.query.searchParams){
        filter.model_no = {$regex:req.query.searchParams, $options:"i"};
      }
      const result = await carsCollection.find(filter).toArray();
      res.send(result);
    })
            // car-details (by id)
    app.get("/carDetail/:id", async(req,res)=>{
      const id = req.params.id;
      const query= {_id: new ObjectId(id)};
      const result = await carsCollection.findOne(query);
      res.send(result);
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
