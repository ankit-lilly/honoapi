#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { SdrAppEcsStack } from "../lib/sdrapp-ecs-stack";
import { SdrAppLambdaStack } from "../lib/sdrapp-lambda-stack";
import { PermissionsBoundary } from "aws-cdk-lib";

const app = new cdk.App();
const account =
  process.env.CDK_DEFAULT_ACCOUNT ??
  process.env.AWS_ACCOUNT_ID ??
  (app.node.tryGetContext("account") as string | undefined);
const region =
  process.env.CDK_DEFAULT_REGION ??
  process.env.AWS_REGION ??
  (app.node.tryGetContext("region") as string | undefined) ??
  "us-east-2";

if (!account) {
  throw new Error(
    "Missing AWS account for CDK stack. Set CDK_DEFAULT_ACCOUNT/AWS_ACCOUNT_ID, or add context.account in infra/cdk.json, or deploy with --profile.",
  );
}

const commonProps: cdk.StackProps = {
  permissionsBoundary: PermissionsBoundary.fromName("LZ-IAM-Boundary"),
  env: {
    account,
    region,
  },
};

// ECS Stack (existing)
new SdrAppEcsStack(app, "SDRAppEcsStack", {
  ...commonProps,
  description: "DTF ECS Dev POC",
});

// Lambda Stack (new)
new SdrAppLambdaStack(app, "SDRAppLambdaStack", {
  ...commonProps,
  description: "SDR API on AWS Lambda",
});
