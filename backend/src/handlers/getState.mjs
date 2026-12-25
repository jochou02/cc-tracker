import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import { authenticate, response, validateUserId } from "../lib/validate.mjs";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient());
const TABLE = process.env.TABLE_NAME;

export async function handler(event) {
  // Any household member may read anyone's page.
  if (!authenticate(event)) return response(401, { error: "Sign in required" });

  const userId = event.queryStringParameters?.user;
  if (!validateUserId(userId)) {
    return response(400, { error: "Invalid or missing user" });
  }

  const { Item } = await ddb.send(new GetCommand({
    TableName: TABLE,
    Key: { pk: `USER#${userId}`, sk: "STATE" },
  }));

  return response(200, {
    creditState: Item?.creditState ?? {},
    hiddenCredits: Item?.hiddenCredits ?? [],
  });
}
