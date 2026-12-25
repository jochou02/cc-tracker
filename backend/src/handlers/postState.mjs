import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { ANY_USER, authenticate, parseStateWrite, response } from "../lib/validate.mjs";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient());
const TABLE = process.env.TABLE_NAME;

const userKey = user => ({ pk: `USER#${user}`, sk: "STATE" });

export async function handler(event) {
  const caller = authenticate(event);
  if (!caller) return response(401, { error: "Sign in required" });

  const write = parseStateWrite(event.body);
  if (write.error) return response(400, { error: write.error });
  // Each person may only change their own page.
  if (caller !== ANY_USER && caller !== write.user) {
    return response(403, { error: "You can only change your own credits" });
  }

  if (write.hiddenCredits) {
    await saveHiddenCredits(write.user, write.hiddenCredits);
  } else {
    await saveCreditEntry(write.user, write.entry);
  }
  return response(200, { ok: true });
}

function saveHiddenCredits(user, hiddenCredits) {
  return ddb.send(new UpdateCommand({
    TableName: TABLE,
    Key: userKey(user),
    UpdateExpression: "SET #hidden = :hidden, #updatedAt = :now",
    ExpressionAttributeNames: { "#hidden": "hiddenCredits", "#updatedAt": "updatedAt" },
    ExpressionAttributeValues: { ":hidden": hiddenCredits, ":now": new Date().toISOString() },
  }));
}

async function saveCreditEntry(user, { creditId, value }) {
  const setEntry = () => ddb.send(new UpdateCommand({
    TableName: TABLE,
    Key: userKey(user),
    // A nested path can't be set until its parent map exists.
    ConditionExpression: "attribute_exists(#creditState)",
    UpdateExpression: "SET #creditState.#creditId = :entry, #updatedAt = :now",
    ExpressionAttributeNames: {
      "#creditState": "creditState",
      "#creditId": creditId,
      "#updatedAt": "updatedAt",
    },
    ExpressionAttributeValues: { ":entry": value, ":now": new Date().toISOString() },
  }));

  try {
    await setEntry();
  } catch (error) {
    if (error.name !== "ConditionalCheckFailedException") throw error;

    // First write for this user: create the map, then retry.
    await ddb.send(new UpdateCommand({
      TableName: TABLE,
      Key: userKey(user),
      UpdateExpression: "SET #creditState = if_not_exists(#creditState, :empty)",
      ExpressionAttributeNames: { "#creditState": "creditState" },
      ExpressionAttributeValues: { ":empty": {} },
    }));
    await setEntry();
  }
}
