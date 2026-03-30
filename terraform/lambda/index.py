import json
import logging
import os

import boto3

logger = logging.getLogger()
logger.setLevel(logging.INFO)

ecs = boto3.client("ecs")

ECS_CLUSTER_ARN = os.environ["ECS_CLUSTER_ARN"]
ECS_TASK_DEFINITION = os.environ["ECS_TASK_DEFINITION"]
ECS_SUBNETS = os.environ["ECS_SUBNETS"].split(",")
ECS_SECURITY_GROUPS = os.environ["ECS_SECURITY_GROUPS"].split(",")


def handler(event, context):
    http_method = event.get("httpMethod", "")
    resource = event.get("resource", "")

    logger.info("Incoming request: %s %s", http_method, resource)

    if http_method == "GET" and resource == "/status-check":
        return _status_check()
    elif http_method == "POST" and resource == "/run":
        return _run_task(event)
    else:
        return {
            "statusCode": 404,
            "headers": {"Content-Type": "application/json"},
            "body": json.dumps({"error": "not found"}),
        }


def _status_check():
    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps({"status": "ok"}),
    }


def _run_task(event):
    try:
        body = json.loads(event.get("body") or "{}")

        command = body.get("command")
        environment = body.get("environment")

        container_override = {"name": "agent-task"}

        if command is not None:
            if isinstance(command, str):
                command = [command]
            container_override["command"] = command

        if environment is not None:
            container_override["environment"] = [
                {"name": k, "value": v} for k, v in environment.items()
            ]

        response = ecs.run_task(
            cluster=ECS_CLUSTER_ARN,
            taskDefinition=ECS_TASK_DEFINITION,
            launchType="FARGATE",
            networkConfiguration={
                "awsvpcConfiguration": {
                    "subnets": ECS_SUBNETS,
                    "securityGroups": ECS_SECURITY_GROUPS,
                    "assignPublicIp": "DISABLED",
                }
            },
            overrides={"containerOverrides": [container_override]},
        )

        task_arns = [task["taskArn"] for task in response["tasks"]]
        logger.info("ECS tasks launched: %s", task_arns)

        return {
            "statusCode": 200,
            "headers": {"Content-Type": "application/json"},
            "body": json.dumps({"message": "task launched", "taskArns": task_arns}),
        }

    except Exception as exc:
        logger.error("Failed to launch ECS task: %s", exc, exc_info=True)
        return {
            "statusCode": 500,
            "headers": {"Content-Type": "application/json"},
            "body": json.dumps({"error": str(exc)}),
        }
