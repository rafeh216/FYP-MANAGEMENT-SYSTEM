// SERVER/seedCoordinator.js
const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config();

const User = require("./models/User");

async function seedCoordinator() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("MONGODB_URI not set in .env");
    process.exit(1);
  }

  const email = process.env.COORDINATOR_EMAIL;
  const password = process.env.COORDINATOR_PASSWORD;
  if (!email || !password) {
    console.error("COORDINATOR_EMAIL or COORDINATOR_PASSWORD not set in .env");
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB");

    const overwrite =
      String(process.env.OVERWRITE_COORDINATOR).toLowerCase() === "true";

    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      user = new User({
        name: "FYP Coordinator",
        email,
        password,
        role: "Coordinator",
        isPasswordChanged: false,
      });
      await user.save();
      console.log("Coordinator created:", email);
    } else {
      if (overwrite) {
        user.name = "FYP Coordinator";
        user.password = password; // pre('save') will hash
        user.role = "Coordinator";
        user.isPasswordChanged = false;
        await user.save();
        console.log("Coordinator updated (password/name overwritten):", email);
      } else {
        console.log(
          "Coordinator already exists. To overwrite password, set OVERWRITE_COORDINATOR=true in .env and re-run."
        );
      }
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("Error seeding coordinator:", err);
    process.exit(1);
  }
}

seedCoordinator();
