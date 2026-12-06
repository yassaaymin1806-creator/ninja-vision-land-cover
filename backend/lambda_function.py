import json
import base64
import boto3

runtime = boto3.client("sagemaker-runtime", region_name="eu-north-1")

def lambda_handler(event, context):
    try:
        body = event.get("body", "")
        if event.get("isBase64Encoded"):
            body = base64.b64decode(body).decode("utf-8")

        response = runtime.invoke_endpoint(
            EndpointName="ninja-vision-eurosat-endpoint",
            ContentType="application/json",
            Body=body
        )
        result = response["Body"].read().decode("utf-8")

        return {
            "statusCode": 200,
            "headers": {"Content-Type": "application/json"},
            "body": result
        }
    except Exception as e:
        return {
            "statusCode": 500,
            "headers": {"Content-Type": "application/json"},
            "body": json.dumps({"error": str(e)})
        }