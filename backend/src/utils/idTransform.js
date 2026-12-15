export function applyIdTransform(schema) {
  const transform = (_doc, ret) => {
    if (ret._id !== undefined && ret.id === undefined) {
      ret.id = String(ret._id);
    }
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  };

  schema.set("toJSON", {
    virtuals: true,
    versionKey: false,
    transform
  });

  schema.set("toObject", {
    virtuals: true,
    versionKey: false,
    transform
  });
}

export function leanToJson(doc) {
  if (!doc) return doc;
  const obj = { ...doc };
  if (obj._id !== undefined && obj.id === undefined) {
    obj.id = String(obj._id);
  }
  delete obj._id;
  delete obj.__v;
  delete obj.passwordHash;
  return obj;
}
