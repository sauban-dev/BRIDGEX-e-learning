import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: "platform"
    },
    allowRegistrations: {
      type: Boolean,
      default: true
    },
    requireApproval: {
      type: Boolean,
      default: true
    },
    emailNotifications: {
      type: Boolean,
      default: true
    },
    maintenanceMode: {
      type: Boolean,
      default: false
    },
    certificateSignatories: {
      leftName: { type: String, trim: true, default: "Shyamjith" },
      leftTitle: { type: String, trim: true, default: "Chief Executive Officer" },
      rightName: { type: String, trim: true, default: "Muhammed Souban" },
      rightTitle: { type: String, trim: true, default: "Managing Director" },
      organizationName: { type: String, trim: true, default: "BridgeX Learning" },
      websiteUrl: { type: String, trim: true, default: "bridgex.com" }
    }
  },
  {
    timestamps: true
  }
);

settingsSchema.statics.getPlatformSettings = async function getPlatformSettings() {
  let doc = await this.findOne({ key: "platform" });
  if (!doc) {
    doc = await this.create({ key: "platform" });
  }
  return doc;
};

applyIdTransform(settingsSchema);

const origTransform = settingsSchema.get("toJSON").transform;
settingsSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform(doc, ret) {
    origTransform(doc, ret);
    delete ret.key;
    return ret;
  }
});

export const Settings = mongoose.model("Settings", settingsSchema);
