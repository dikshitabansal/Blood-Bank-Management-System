var app = angular.module("bloodApp",[])

/* =========================
   LOGIN
========================= */
app.controller("loginCtrl",function($scope,$http){

$scope.user={}

$scope.login=function(){

$http.post("http://localhost:3000/login",$scope.user)
.then(function(res){

if(!res.data){
alert("No response from server")
return
}

if(res.data.message){
alert(res.data.message)
return
}

// SUCCESS
localStorage.setItem("user",JSON.stringify(res.data))

if(res.data.role==="hospital"){
window.location="hospital.html"
}else{
window.location="dashboard.html"
}

})
.catch(function(err){
console.log(err)
alert("Server not reachable")
})

}
})

/* =========================
   REGISTER CONTROLLER
========================= */
app.controller("registerCtrl", function($scope, $http){

$scope.user = {}
$scope.donor = {}
$scope.hospital = {}

$scope.register = function(){

if(!$scope.user.role){
alert("Select role")
return
}

$http.post("http://localhost:3000/register",{
user:$scope.user,
donor:$scope.donor,
hospital:$scope.hospital
})
.then(function(res){

alert(res.data.message)

if(!res.data.message.includes("Successfully")){
return
}

window.location="login.html"

})
.catch(function(err){
console.log(err)
alert("Server error")
})

}

})

/* =========================
   DASHBOARD (DONOR)
========================= */
app.controller("dashboardCtrl",function($scope,$http){

$scope.hospitals = []

$scope.loadUser=function(){
$scope.user = JSON.parse(localStorage.getItem("user"))
}

// ✅ LOAD HOSPITALS
$scope.loadHospitals = function(){
$http.get("http://localhost:3000/hospitals")
.then(res=> $scope.hospitals = res.data)
}

// ✅ REGISTER
$scope.registerToHospital=function(){

if(!$scope.selectedHospital){
alert("Select hospital")
return
}

let user = JSON.parse(localStorage.getItem("user"))

$http.post("http://localhost:3000/registerToHospital",{
userId: user.id,
hospitalId: $scope.selectedHospital
})
.then(function(res){

alert(res.data.message)

})
.catch(function(){
alert("Error")
})

}

$scope.goEligibility=()=> window.location="eligibility.html"
$scope.goRequest = () => window.location = "request.html"
$scope.goCertificates=()=> window.location="certificates.html"
$scope.goHistory=()=> window.location="history.html"

$scope.logout=function(){
localStorage.removeItem("user")
window.location="home.html"
}

})

/* =========================
   ELIGIBILITY
========================= */
app.controller("eligibilityCtrl",function($scope,$http){

$scope.form={}

$scope.submitEligibility=function(){

let f = $scope.form

// 🔥 convert to numbers
f.weight = Number(f.weight)
f.age = Number(f.age)
f.hemoglobin = Number(f.hemoglobin)
f.bpHigh = Number(f.bpHigh)
f.bpLow = Number(f.bpLow)

let reasons=[]
let status="Eligible"

if(f.weight<50){status="Not Eligible";reasons.push("Low weight")}
if(f.age<18||f.age>65){status="Not Eligible";reasons.push("Age issue")}
if(f.hemoglobin<12.5){status="Not Eligible";reasons.push("Low hemoglobin")}
if(f.bpHigh>140||f.bpLow<60){status="Not Eligible";reasons.push("BP issue")}
if(f.recentDonation==="Yes"){status="Not Eligible";reasons.push("Recent donation")}
if(f.medicalCondition==="Yes"){status="Not Eligible";reasons.push("Medical condition")}
if(f.medication==="Yes"){status="Not Eligible";reasons.push("Medication")}
if(f.tattoo==="Yes"){status="Not Eligible";reasons.push("Tattoo")}
if(!f.agree){status="Not Eligible";reasons.push("Consent not given")}

let user = JSON.parse(localStorage.getItem("user"))

$http.post("http://localhost:3000/saveEligibility",{
userId:user.id,
status:status,
reasons:reasons
}).then(()=>{

// UPDATE LOCAL
user.eligibility_status=status
user.eligibility_reason=JSON.stringify(reasons)

localStorage.setItem("user",JSON.stringify(user))

alert("Submitted")
window.location="dashboard.html"

})

}

})

/* =========================
   HISTORY
========================= */
app.controller("historyCtrl",function($scope,$http){

let user = JSON.parse(localStorage.getItem("user"))

$http.get("http://localhost:3000/history/"+user.id)
.then(res=> $scope.history=res.data)

})

/* =========================
   CERTIFICATES (DONOR)
========================= */
app.controller("certificateCtrl",function($scope,$http){

let user = JSON.parse(localStorage.getItem("user"))

$http.get("http://localhost:3000/certificates/"+user.id)
.then(res=> $scope.certificates=res.data)

$scope.download=function(c){

let text = `
Blood Donation Certificate

Name: ${user.name}
Blood Group: ${user.blood_group}
Date: ${new Date(c.date || c.issue_date).toLocaleString()}

Thank you ❤️
`

let blob = new Blob([text], {type:"text/plain"})
let a = document.createElement("a")
a.href = URL.createObjectURL(blob)
a.download="certificate.txt"
a.click()

}

})

/* =========================
   FILTER
========================= */
app.filter('jsonParse',function(){
return input=>{try{return JSON.parse(input)}catch{return []}}
})

/* =========================
   HOSPITAL CONTROLLER (FIXED)
========================= */
app.controller("hospitalCtrl", function($scope, $http){

$scope.init = function(){

  $scope.tab = "requests"   // 👈 IMPORTANT
  $scope.user = JSON.parse(localStorage.getItem("user"))

  // LOAD DONORS
  $http.get("http://localhost:3000/hospitalDonors/" + $scope.user.id)
    .then(res => {
      $scope.donors = res.data
    })

    $scope.loadBloodRequests()
  // LOAD SLOT REQUESTS
  $scope.loadSlotRequests()
}

// 🔥 LOAD BLOOD REQUESTS
$scope.loadBloodRequests = function(){
  $http.get("http://localhost:3000/bloodRequests/" + $scope.user.id)
    .then(function(res){
      console.log("Blood Requests:", res.data) // 👈 DEBUG
      $scope.bloodRequests = res.data
    })
    .catch(function(err){
      console.log("Error loading blood requests", err)
    })
}

// 🔥 LOAD SLOT REQUESTS (FIXED POSITION)
$scope.loadSlotRequests = function(){
  $http.get("http://localhost:3000/slotRequests/" + $scope.user.id)
    .then(function(res){
      console.log("Slot Requests:", res.data)
      $scope.requests = res.data
    })
}

// 🔥 APPROVE
$scope.approve = function(id){
  $http.post("http://localhost:3000/approveSlot", {requestId:id})
    .then(()=>{
      alert("Approved")
      $scope.loadSlotRequests()
    })
}

// 🔥 REJECT
$scope.reject = function(id){
  $http.post("http://localhost:3000/rejectSlot", {requestId:id})
    .then(()=>{
      alert("Rejected")
      $scope.loadSlotRequests()
    })
}

// ADD BLOOD REQUEST
$scope.addRequest = function(){

  if(!$scope.newRequest.patient_name || !$scope.newRequest.blood_group || !$scope.newRequest.units){
    alert("Fill all fields")
    return
  }

  $http.post("http://localhost:3000/addBloodRequest", {
    hospitalId: $scope.user.id,
    patient_name: $scope.newRequest.patient_name,
    blood_group: $scope.newRequest.blood_group,
    units: $scope.newRequest.units
  })
  .then(() => {

    alert("Request Added")

    $scope.newRequest = {}

    $scope.loadRequests()
  })
}

// SWITCH TAB
$scope.changeTab = function(tab){
  $scope.tab = tab
}

// LOGOUT
$scope.logout = function(){
  localStorage.clear()
  window.location = "home.html"
}

})
app.controller("requestCtrl", function($scope, $http){

$scope.req = {}
$scope.hospitals = []

let user = JSON.parse(localStorage.getItem("user"))

// 🔥 LOAD HOSPITALS
$http.get("http://localhost:3000/myHospitals/" + user.id)
.then(function(res){
  console.log("Hospitals:", res.data) // 👈 DEBUG
  $scope.hospitals = res.data
})
.catch(function(err){
  console.log(err)
})

$scope.submit = function(){

  console.log("BUTTON CLICKED") // 👈 MUST PRINT

  let user = JSON.parse(localStorage.getItem("user"))

  console.log("DATA:", {
    userId: user.id,
    hospitalId: $scope.req.hospital_id,
    date: $scope.req.date,
    time: $scope.req.time_slot
  })

  if(!$scope.req.hospital_id || !$scope.req.date || !$scope.req.time_slot){
    alert("Fill all fields")
    return
  }

  $http.post("http://localhost:3000/requestSlot", {
    userId: user.id,
    hospitalId: $scope.req.hospital_id,
    date: $scope.req.date,
    time: $scope.req.time_slot
  })
  .then(function(res){
    console.log("SUCCESS:", res.data)
    alert("Slot Requested")
  })
  .catch(function(err){
    console.log("ERROR:", err)
    alert("Request failed")
  })
}

})