const express = require('express')
const app = express()
app.use(express.json())

const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const bcrypt = require('bcrypt')

const dbPath = path.join(__dirname, 'userData.db')

let db = null

const initilizeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server Running at http://localhost:3000')
    })
  } catch (e) {
    console.log(`DB Error : ${e.message}`)
    process.exit(1)
  }
}

initilizeDBAndServer()

//---API 1 POST : "/register"
// "username": "adam_richard",
//   "name": "Adam Richard",
//   "password": "richard_567",
//   "gender": "male",
//   "location": "Detroit"

app.post('/register', async (request, response) => {
  const {username, name, password, gender, location} = request.body
  const hashedPassword = await bcrypt.hash(password, 10)
  const userNameQuery = `SELECT * FROM user WHERE username = '${username}' ; `
  const dbUser = await db.get(userNameQuery)
  if (dbUser !== undefined) {
    response.status(400)
    response.send('User already exists')
  } else if (password.length < 5) {
    response.status(400)
    response.send('Password is too short')
  } else {
    const createUserQuery = `
      INSERT INTO 
      user    (username,name,password,gender,location)
      VALUES  ('${username}','${name}','${hashedPassword}','${gender}','${location}')
      `
    await db.run(createUserQuery)
    response.status(200)
    response.send(`User created successfully`)
  }
})

//---API 2 ---Login------

app.post('/login', async (request, response) => {
  const {username, password} = request.body

  const userQuery = `SELECT * FROM user WHERE username = '${username}';`
  const dbUser = await db.get(userQuery)
  if (dbUser === undefined) {
    response.status(400)
    response.send('Invalid user')
  } else {
    const isPasswordCorrect = await bcrypt.compare(password, dbUser.password)

    if (!isPasswordCorrect) {
      response.status(400)
      response.send('Invalid password')
    } else {
      response.status(200)
      response.send('Login success!')
    }
  }
})

//---API 3---change password------

app.put('/change-password', async (request, response) => {
  const {username, oldPassword, newPassword} = request.body

  const userQuery = `SELECT * FROM user WHERE username = '${username}';`
  const dbUser = await db.get(userQuery)

  if (dbUser === undefined) {
    response.status(400)
    response.send('Invalid user')
  } else {
    const isOldPasswordCorrect = await bcrypt.compare(
      oldPassword,
      dbUser.password,
    )
    if (!isOldPasswordCorrect) {
      response.status(400)
      response.send('Invalid current password')
    } else if (newPassword.length < 5) {
      response.status(400)
      response.send('Password is too short')
    } else {
      const hashedNewPassword = await bcrypt.hash(newPassword, 10)
      const updateQuery = `
        UPDATE user
        SET password = '${hashedNewPassword}'
        WHERE username = '${username}';
      `
      await db.run(updateQuery)
      response.status(200)
      response.send('Password updated')
    }
  }
})

module.exports = app
