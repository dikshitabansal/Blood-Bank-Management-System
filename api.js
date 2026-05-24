const express = require('express')
const mysql = require('mysql')
const cors = require('cors')

const app = express()

app.use(cors())
app.use(express.json())
app.use(express.static('public'))

// DB CONNECTION
const db = mysql.createConnection({
host:'localhost',
user:'root',
password:'root',
database:'bloodbankwp2'
})

db.connect(err=>{
if(err){
console.log("DB ERROR:", err)
}else{
console.log("MySQL Connected")
}
})

/* =========================
   LOGIN
========================= */
app.post('/login',(req,res)=>{

const {email,password} = req.body

db.query(
`SELECT Users.*, 
Donor.age, 
Donor.gender, 
Donor.blood_group, 
Donor.phone, 
Donor.address,
Donor.eligibility_status,
Donor.eligibility_reason,
blood_bank.name AS hospital_name,
blood_bank.location,
blood_bank.contact_no
FROM users
LEFT JOIN donor ON users.id = donor.user_id
LEFT JOIN blood_bank ON users.id = blood_bank.user_id
WHERE users.email=? AND users.password=?`,
[email,password],
(err,result)=>{

if(err){
console.log(err)
return res.send({message:"Error"})
}

if(result.length>0){
res.send(result[0])
}else{
res.send({message:"Invalid credentials"})
}

})

})

/* =========================
   REGISTER
========================= */
app.post('/register',(req,res)=>{

const { user, donor, hospital } = req.body

db.query("SELECT * FROM users WHERE email=?",[user.email],(err,existing)=>{

if(existing.length>0){
return res.send({message:"Email already exists"})
}

db.query(
"INSERT INTO users(name,email,password,role) VALUES (?,?,?,?)",
[user.name,user.email,user.password,user.role],
(err,result)=>{

const userId = result.insertId

// DONOR
if(user.role==="individual"){

db.query(
"INSERT INTO donor(user_id,name,age,gender,blood_group,phone,address) VALUES (?,?,?,?,?,?,?)",
[
userId,
user.name,
donor.age,
donor.gender,
donor.blood_group,
donor.phone,
donor.address
],
()=> res.send({message:"Donor Registered Successfully"})
)

}

// HOSPITAL
else{

db.query(
"INSERT INTO blood_bank(user_id,name,location,contact_no) VALUES (?,?,?,?)",
[
userId,
user.name,
hospital.location,
hospital.contact_no
],
()=> res.send({message:"Hospital Registered Successfully"})
)

}

})

})

})

/* =========================
   SAVE ELIGIBILITY
========================= */
app.post('/saveEligibility',(req,res)=>{

const { userId, status, reasons } = req.body

db.query(
`UPDATE donor 
SET eligibility_status=?, eligibility_reason=? 
WHERE user_id=?`,
[
status,
JSON.stringify(reasons),
userId
],
()=>{

db.query(
`INSERT INTO eligibility_history(user_id,status,reasons,date) 
VALUES (?,?,?,NOW())`,
[
userId,
status,
JSON.stringify(reasons)
],
()=> res.send({message:"Saved"})
)

})

})

/* =========================
   HISTORY
========================= */
app.get('/history/:userId',(req,res)=>{

db.query(
"SELECT * FROM eligibility_history WHERE user_id=? ORDER BY date DESC",
[req.params.userId],
(err,result)=> res.send(result)
)

})

/* =========================
   HOSPITALS LIST
========================= */
app.get('/hospitals',(req,res)=>{
db.query("SELECT * FROM blood_bank",(err,result)=>{
res.send(result)
})
})

/* =========================
   REGISTER DONOR TO HOSPITAL
========================= */
app.post('/registerToHospital',(req,res)=>{

const { userId, hospitalId } = req.body

db.query(
"SELECT donor_id FROM donor WHERE user_id=?",
[userId],
(err,result)=>{

if(result.length===0) return res.send({message:"Donor not found"})

const donorId = result[0].donor_id

db.query(
"INSERT INTO donor_hospital(donor_id,hospital_id) VALUES (?,?)",
[donorId,hospitalId],
()=> res.send({message:"Registered Successfully"})
)

})

})

/* =========================
   HOSPITAL DONORS
========================= */
app.get('/hospitalDonors/:userId',(req,res)=>{

db.query(
"SELECT bank_id FROM blood_bank WHERE user_id=?",
[req.params.userId],
(err,result)=>{

if(result.length===0) return res.send([])

const hospitalId = result[0].bank_id

db.query(
`SELECT donor.name, donor.blood_group, donor.eligibility_status
FROM donor
JOIN donor_hospital ON donor.donor_id = donor_hospital.donor_id
WHERE donor_hospital.hospital_id=?`,
[hospitalId],
(err2,data)=> res.send(data)
)

})

})

/* =========================
   SLOT REQUEST
========================= */
app.post('/requestSlot',(req,res)=>{

const { userId, hospitalId, date, time } = req.body

console.log("Incoming request:", req.body) // 👈 DEBUG

db.query(
"SELECT donor_id FROM donor WHERE user_id=?",
[userId],
(err,result)=>{

if(err){
console.log(err)
return res.send({message:"Error"})
}

if(result.length===0){
return res.send({message:"Donor not found"})
}

const donorId = result[0].donor_id

db.query(
`INSERT INTO slot_request(donor_id,hospital_id,request_date,time_slot,status)
VALUES (?,?,?,?, 'Pending')`,
[donorId,hospitalId,date,time],
(err2)=>{

if(err2){
console.log("Insert error:", err2)
return res.send({message:"Insert failed"})
}

console.log("Inserted successfully") // 👈 DEBUG
res.send({message:"Requested"})
})

})

})

/* =========================
   GET SLOT REQUESTS
========================= */
app.get('/slotRequests/:userId',(req,res)=>{

db.query(
"SELECT bank_id FROM blood_bank WHERE user_id=?",
[req.params.userId],
(err,result)=>{

if(err || result.length===0){
return res.send([])
}

const hospitalId = result[0].bank_id

db.query(
`SELECT slot_request.*, donor.name
FROM slot_request
JOIN donor ON slot_request.donor_id = donor.donor_id
WHERE slot_request.hospital_id=?`,
[hospitalId],
(err2,data)=>{

if(err2){
console.log(err2)
return res.send([])
}

res.send(data)
})

})
})

/* =========================
   INVENTORY
========================= */
app.get('/inventory/:userId',(req,res)=>{

db.query(
"SELECT bank_id FROM blood_bank WHERE user_id=?",
[req.params.userId],
(err,result)=>{

const hospitalId = result[0].bank_id

db.query(
"SELECT * FROM blood_inventory WHERE hospital_id=?",
[hospitalId],
(err2,data)=> res.send(data)
)

})

})

/* =========================
   ADD BLOOD REQUEST
========================= */
app.post('/addBloodRequest',(req,res)=>{

const {hospitalId, patient_name, blood_group, units} = req.body

// STEP 1: get bank_id
db.query(
"SELECT bank_id FROM blood_bank WHERE user_id=?",
[hospitalId],
(err,result)=>{

if(err || result.length===0){
return res.send({message:"Hospital not found"})
}

const bankId = result[0].bank_id

// STEP 2: insert using bank_id
db.query(
`INSERT INTO Blood_Request(hospital_id,patient_name,blood_group,units)
VALUES (?,?,?,?)`,
[bankId, patient_name, blood_group, units],
(err2)=>{
if(err2){
console.log(err2)
return res.send({message:"Error"})
}
res.send({message:"Request added"})
})

})

})

/* =========================
   GET BLOOD REQUESTS
========================= */
app.get('/bloodRequests/:userId',(req,res)=>{

// STEP 1: get hospital bank_id
db.query(
"SELECT bank_id FROM blood_bank WHERE user_id=?",
[req.params.userId],
(err,result)=>{

if(err || result.length===0){
return res.send([])
}

const bankId = result[0].bank_id

// STEP 2: get requests using bank_id
db.query(
`SELECT * FROM Blood_Request 
WHERE hospital_id=? 
ORDER BY request_id DESC`,
[bankId],
(err2,data)=>{
if(err2){
console.log(err2)
return res.send([])
}
res.send(data)
})

})

})

/* =========================
   APPROVE SLOT
========================= */
app.post('/approveSlot',(req,res)=>{

const { requestId } = req.body

db.query(
"UPDATE slot_request SET status='Approved' WHERE request_id=?",
[requestId],
()=> res.send({message:"Approved"})
)

})

/* =========================
   REJECT SLOT
========================= */
app.post('/rejectSlot',(req,res)=>{

const { requestId } = req.body

db.query(
"UPDATE slot_request SET status='Rejected' WHERE request_id=?",
[requestId],
()=> res.send({message:"Rejected"})
)
})

/* =========================
   GET DONOR REGISTERED HOSPITALS
========================= */
app.get('/myHospitals/:userId',(req,res)=>{

db.query(
"SELECT donor_id FROM donor WHERE user_id=?",
[req.params.userId],
(err,result)=>{

if(err || result.length===0){
return res.send([])
}

const donorId = result[0].donor_id

db.query(
`SELECT blood_bank.bank_id, blood_bank.name
FROM blood_bank
JOIN donor_hospital 
ON blood_bank.bank_id = donor_hospital.hospital_id
WHERE donor_hospital.donor_id=?`,
[donorId],
(err2,data)=> res.send(data)
)

})

})
/* =========================
   START SERVER
========================= */
app.listen(3000,()=> console.log("Server running on port 3000"))