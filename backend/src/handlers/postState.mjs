import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { parseStateWrite, response, validateApiKey } from "../lib/validate.mjs";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient());
const TABLE = process.env.TABLE_NAME;

const userKey = user => ({ pk: `USER#${user}`, sk: "STATE" });

export async function handler(event) {
  const authError = validateApiKey(event);
  if (authError) return authError;

  const write = parseStateWrite(event.body);
  if (write.error) return response(400, { error: write.error });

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
