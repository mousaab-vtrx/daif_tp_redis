const express = require('express')
const { MongoClient } = require('mongodb')
const { createClient } = require('redis')

const app = express()
const mongo = new MongoClient(process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/tp_redis')
const products = mongo.db().collection('products')
const redis = createClient({ url: process.env.REDIS_URL || 'redis://127.0.0.1:6379' })
redis.on('error', console.error)

app.get('/seed/products', async (req, res) => {
  const response = await fetch('https://dummyjson.com/products?limit=0')
  if (!response.ok) return res.status(502).json({ error: 'DummyJSON indisponible' })

  const data = await response.json()
  const result = await products.bulkWrite(data.products.map(product => ({
    updateOne: {
      filter: { _id: product.id },
      update: { $setOnInsert: product },
      upsert: true
    }
  })))
  if (result.upsertedCount) await redis.incr('products:version')
  res.json({ inserted: result.upsertedCount })
})

app.get('/products', async (req, res) => {
  const start = performance.now()
  const send = (products, cache) => res.json({
    products, cache, duration: Number((performance.now() - start).toFixed(3))
  })

  const { limit = '10', skip = '0' } = req.query
  const valid = value => typeof value === 'string' && /^\d+$/.test(value) && Number.isSafeInteger(+value)
  if (!valid(limit) || !valid(skip) || +limit === 0) {
    return res.status(400).json({ error: 'Entiers requis avec limit > 0 et skip >= 0' })
  }

  const version = await redis.get('products:version') || '0'
  const key = req.originalUrl + ':' + version
  const cached = await redis.get(key)
  if (cached) return send(JSON.parse(cached), 'HIT')

  const page = await products.find({}, { projection: { _id: 0 } })
    .sort({ _id: 1 }).skip(+skip).limit(+limit).toArray()
  await redis.set(key, JSON.stringify(page), { EX: 60 })
  send(page, 'MISS')
})

async function start() {
  await mongo.connect()
  await redis.connect()
  app.listen(3000, () => console.log('http://localhost:3000'))
}

start().catch(error => {
  console.error(error)
  process.exit(1)
})
