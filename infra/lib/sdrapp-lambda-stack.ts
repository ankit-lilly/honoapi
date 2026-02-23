import * as path from "node:path";
import * as cdk from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaNodejs from "aws-cdk-lib/aws-lambda-nodejs";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as iam from "aws-cdk-lib/aws-iam";
import type { Construct } from "constructs";

export type SdrAppLambdaStackProps = cdk.StackProps & {
  vpcId?: string;
  taskSharedSecurityGroupId?: string;
  neptuneSecretName?: string;
  neptuneSecretRegion?: string;
};

export class SdrAppLambdaStack extends cdk.Stack {
  public readonly apiUrl: string;

  constructor(scope: Construct, id: string, props?: SdrAppLambdaStackProps) {
    super(scope, id, props);

    const vpcId = props?.vpcId ?? (this.node.tryGetContext("vpcId") as string | undefined);
    const taskSharedSecurityGroupId =
      props?.taskSharedSecurityGroupId ??
      (this.node.tryGetContext("taskSharedSecurityGroupId") as string | undefined);
    const neptuneSecretName =
      props?.neptuneSecretName ??
      (this.node.tryGetContext("neptuneSecretName") as string | undefined) ??
      "sdrneptunecreds";
    const neptuneSecretRegion =
      props?.neptuneSecretRegion ??
      (this.node.tryGetContext("neptuneSecretRegion") as string | undefined) ??
      "us-east-2";

    // VPC configuration (required for Neptune access)
    let vpc: ec2.IVpc | undefined;
    let securityGroups: ec2.ISecurityGroup[] | undefined;

    if (vpcId) {
      vpc = ec2.Vpc.fromLookup(this, "Vpc", { vpcId });

      if (taskSharedSecurityGroupId) {
        const sharedSg = ec2.SecurityGroup.fromSecurityGroupId(
          this,
          "SharedSecurityGroup",
          taskSharedSecurityGroupId,
        );
        securityGroups = [sharedSg];
      }
    }

    // Lambda function using NodejsFunction for TypeScript bundling
    const fn = new lambdaNodejs.NodejsFunction(this, "SdrApiLambda", {
      entry: path.join(__dirname, "../../src/lambda.ts"),
      handler: "handler",
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 512,
      timeout: cdk.Duration.seconds(30),
      environment: {
        NODE_OPTIONS: "--enable-source-maps",
        NEPTUNE_SECRET_NAME: neptuneSecretName,
        NEPTUNE_SECRET_REGION: neptuneSecretRegion,
      },
      bundling: {
        minify: true,
        sourceMap: true,
        target: "node22",
        format: lambdaNodejs.OutputFormat.ESM,
        mainFields: ["module", "main"],
        esbuildArgs: {
          "--tree-shaking": "true",
        },
      },
      vpc,
      vpcSubnets: vpc ? { subnetType: ec2.SubnetType.PRIVATE_ISOLATED } : undefined,
      securityGroups,
    });

    // Grant Secrets Manager access
    fn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["secretsmanager:GetSecretValue"],
        resources: [
          `arn:${cdk.Aws.PARTITION}:secretsmanager:${neptuneSecretRegion}:${cdk.Aws.ACCOUNT_ID}:secret:${neptuneSecretName}*`,
        ],
      }),
    );

    // Grant Neptune access
    fn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: [
          "neptune-db:ReadDataViaQuery",
          "neptune-db:WriteDataViaQuery",
          "neptune-db:DeleteDataViaQuery",
        ],
        resources: [
          `arn:${cdk.Aws.PARTITION}:neptune-db:${cdk.Aws.REGION}:${cdk.Aws.ACCOUNT_ID}:cluster-*/*`,
        ],
      }),
    );

    // API Gateway REST API
    const api = new apigateway.LambdaRestApi(this, "SdrApi", {
      handler: fn,
      proxy: true,
      description: "SDR API Gateway",
      deployOptions: {
        stageName: "api",
        throttlingBurstLimit: 100,
        throttlingRateLimit: 50,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
      },
    });

    this.apiUrl = api.url;

    // Outputs
    new cdk.CfnOutput(this, "ApiGatewayUrl", {
      description: "API Gateway URL",
      value: api.url,
    });

    new cdk.CfnOutput(this, "ScalarDocsUrl", {
      description: "Scalar API documentation URL",
      value: `${api.url}scalar`,
    });

    new cdk.CfnOutput(this, "OpenApiJsonUrl", {
      description: "OpenAPI JSON endpoint",
      value: `${api.url}doc`,
    });

    new cdk.CfnOutput(this, "LambdaFunctionName", {
      description: "Lambda function name",
      value: fn.functionName,
    });
  }
}
