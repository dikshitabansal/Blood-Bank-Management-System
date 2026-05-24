CREATE DATABASE bloodbankwp2;
USE bloodbankwp2;

CREATE TABLE Users (
id INT AUTO_INCREMENT PRIMARY KEY,
name VARCHAR(100),
email VARCHAR(100) UNIQUE,
password VARCHAR(100),
role ENUM('individual','hospital')
);

CREATE TABLE Donor (
donor_id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT UNIQUE,
name VARCHAR(100),
age INT,
gender VARCHAR(10),
blood_group VARCHAR(5),
phone VARCHAR(15),
address VARCHAR(200),
eligibility_status VARCHAR(20),
eligibility_reason TEXT,
FOREIGN KEY (user_id) REFERENCES Users(id)
);

CREATE TABLE Blood_Bank (
bank_id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT UNIQUE,
name VARCHAR(100),
location VARCHAR(100),
contact_no VARCHAR(15),
FOREIGN KEY (user_id) REFERENCES Users(id)
);

CREATE TABLE Donor_Hospital (
id INT AUTO_INCREMENT PRIMARY KEY,
donor_id INT,
hospital_id INT,
registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
UNIQUE(donor_id, hospital_id),
FOREIGN KEY (donor_id) REFERENCES Donor(donor_id),
FOREIGN KEY (hospital_id) REFERENCES Blood_Bank(bank_id)
);

CREATE TABLE Slot_Request (
request_id INT AUTO_INCREMENT PRIMARY KEY,
donor_id INT,
hospital_id INT,
request_date DATE,
time_slot VARCHAR(50),
status VARCHAR(20) DEFAULT 'Pending',
FOREIGN KEY (donor_id) REFERENCES Donor(donor_id),
FOREIGN KEY (hospital_id) REFERENCES Blood_Bank(bank_id)
);

CREATE TABLE Blood_Request (
request_id INT AUTO_INCREMENT PRIMARY KEY,
hospital_id INT,
blood_group VARCHAR(5),
units INT,
status VARCHAR(20) DEFAULT 'Pending',
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (hospital_id) REFERENCES Blood_Bank(bank_id)
);

CREATE TABLE Blood_Inventory (
id INT AUTO_INCREMENT PRIMARY KEY,
hospital_id INT,
blood_group VARCHAR(5),
units INT,
last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (hospital_id) REFERENCES Blood_Bank(bank_id)
);

CREATE TABLE Eligibility_History (
id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT,
status VARCHAR(20),
reasons TEXT,
date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

USE bloodbankwp2;

SHOW TABLES;