# MongoDB Atlas setup

Atlas is MongoDB in the cloud. The free cluster is enough for this project. Button names can change a little over time.

1. Create an account on https://www.mongodb.com/atlas and log in.
2. Create a project, for example "LapLearn".
3. Create a cluster. Choose the **Free** plan and a region near you, for example Mumbai.
4. Create a database user. Open **Database Access**, add a user with password login, and give it the role "Read and write to any database". Use a password with only letters and numbers, so it needs no special encoding.
5. Allow your computer. Open **Network Access**, choose **Add IP address**, then **Add current IP address**. When your internet address changes, add the new one.
6. Get the address. Open your cluster, choose **Connect**, then **Drivers**, and copy the connection string.
7. Open server\.env and paste it. Change three things: the user name, the password, and add **laplearn** before the question mark.

```
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/laplearn?retryWrites=true&w=majority
```

8. Test it. Run in: laplearn\server

```
npm run seed
npm start
```

You should see: MongoDB connected. Database: laplearn

## Common problems

| Problem | Reason |
|---|---|
| bad auth: authentication failed | The user name or password is wrong. This is the database user, not your Atlas login |
| Could not connect to any servers | Your IP address is not in Network Access |
| querySrv ECONNREFUSED | Your network blocks this kind of DNS request. Try a phone hotspot |
| Special characters in the password | Encode them, for example @ becomes %40 |

## Tests with Atlas

If you have no local MongoDB, use the same cluster for the tests with another database name. The name must end with _test, because the tests delete that database.

```
TEST_MONGO_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/laplearn_test?retryWrites=true&w=majority
```
