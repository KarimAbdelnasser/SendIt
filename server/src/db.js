const mongoose = require('mongoose');
const { GridFSBucket } = require('mongodb');
const config = require('./config');

let bucket = null;

async function connect() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 15000 });
  bucket = new GridFSBucket(mongoose.connection.db, { bucketName: 'media' });
  console.log('[db] connected');
  return mongoose.connection;
}

function getBucket() {
  if (!bucket) throw new Error('db not connected');
  return bucket;
}

module.exports = { connect, getBucket, mongoose };
