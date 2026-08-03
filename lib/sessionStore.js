const { MongoClient, ObjectId } = require('mongodb');
let db;
let inMemory = false;
let sessionsInMemory = [];

module.exports = {
  async connect(uri){
    if (!uri) return;
    const client = new MongoClient(uri);
    await client.connect();
    db = client.db(process.env.MONGODB_DB || 'plogme');
    await db.collection('sessions').createIndex({ name: 1 }, { unique: true });
  },

  async createSession({ name, platform, pairedJid, meta = {} }){
    if (!db) {
      inMemory = true;
      const doc = { id: String(Date.now()), name, platform, pairedJid, meta, createdAt: new Date(), updatedAt: new Date() };
      sessionsInMemory.push(doc);
      return doc.id;
    }
    const coll = db.collection('sessions');
    const doc = { name, platform, pairedJid, meta, createdAt: new Date(), updatedAt: new Date() };
    const res = await coll.insertOne(doc);
    return res.insertedId;
  },

  async getSessionByName(name){
    if (!db) return sessionsInMemory.find(s => s.name === name) || null;
    return db.collection('sessions').findOne({ name });
  },

  async setPairedJid(name, jid){
    if (!db) {
      const s = sessionsInMemory.find(x => x.name === name);
      if (s) { s.pairedJid = jid; s.updatedAt = new Date(); }
      return;
    }
    return db.collection('sessions').updateOne({ name }, { $set: { pairedJid: jid, updatedAt: new Date() } });
  },

  async listSessions(){
    if (!db) return sessionsInMemory;
    return db.collection('sessions').find().toArray();
  }
};
