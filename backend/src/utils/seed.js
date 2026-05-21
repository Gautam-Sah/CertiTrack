// ============================================
// CertiTrack - Database Seed Script
// ============================================
require("dotenv").config()

const mongoose = require("mongoose")
const User = require("../models/User")
const Department = require("../models/Department")
const Section = require("../models/Section")
const Course = require("../models/Course")

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI)
    console.log("Connected to MongoDB")

    // Create departments
    const departments = await Department.insertMany([
      { name: "Computer Science & Engineering", code: "CSE" },
      { name: "Information Science & Engineering", code: "ISE" },
      { name: "Electronics & Communication", code: "ECE" },
      { name: "Mechanical Engineering", code: "ME" },
      { name: "Civil Engineering", code: "CV" },
      { name: "Electrical Engineering", code: "EE" },
    ])
    console.log("✅ Departments seeded")

    // Create sections for each department
    const sectionData = []
    for (const dept of departments) {
      const code = dept.code
      for (let i = 1; i <= 3; i++) {
        sectionData.push({ name: `${code}-${i}`, department: dept._id })
      }
    }

    await Section.insertMany(sectionData)
    console.log("✅ Sections seeded")

    // Create courses
    const cse = departments.find((d) => d.code === "CSE")
    await Course.insertMany([
      {
        name: "Data Structures",
        code: "CS301",
        department: cse._id,
        semester: 3,
      },
      { name: "Algorithms", code: "CS401", department: cse._id, semester: 4 },
      {
        name: "Database Systems",
        code: "CS501",
        department: cse._id,
        semester: 5,
      },
      {
        name: "Operating Systems",
        code: "CS502",
        department: cse._id,
        semester: 5,
      },
      {
        name: "Machine Learning",
        code: "CS701",
        department: cse._id,
        semester: 7,
      },
    ])
    console.log("✅ Courses seeded")

    // Create admin user
    const adminExists = await User.findOne({
      email: process.env.ADMIN_EMAIL || "admin@certitrack.com",
    })
    if (!adminExists) {
      await User.create({
        name: "Admin",
        email: process.env.ADMIN_EMAIL || "admin@certitrack.com",
        password: process.env.ADMIN_PASSWORD || "Admin@123456",
        role: "admin",
        department: cse._id,
      })
      console.log("✅ Admin user seeded")
    }

    // Create sample faculty
    await User.create({
      name: "Dr. Priya Sharma",
      email: "faculty@certitrack.com",
      password: "Faculty@123",
      role: "faculty",
      department: cse._id,
    })
    console.log("✅ Faculty user seeded")

    console.log("\n🎉 Database seeded successfully!")
    process.exit(0)
  } catch (error) {
    console.error("❌ Seed error:", error.message)
    process.exit(1)
  }
}

seedDB()
