require("dotenv").config();

const {
    Client,
    Environment
} = require("@paypal/paypal-server-sdk");

const environment =
    process.env.PAYPAL_MODE === "live"
        ? Environment.Production
        : Environment.Sandbox;

const paypalClient = new Client({
    clientCredentialsAuthCredentials: {
        oAuthClientId: process.env.PAYPAL_CLIENT_ID,
        oAuthClientSecret: process.env.PAYPAL_CLIENT_SECRET
    },
    environment: environment
});

module.exports = paypalClient;