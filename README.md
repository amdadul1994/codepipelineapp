# Elastic Beanstalk Docker Demo Web App

A lightweight containerized Node.js web application ready to deploy to **AWS Elastic Beanstalk (Docker platform)**.

## Endpoints

- `GET /` — HTML status page showing container host, version, and environment
- `GET /health` — JSON health check (`{"status": "ok", ...}`)
- `GET /api/info` — JSON runtime metadata

## Run Locally

```bash
# Run tests
npm test

# Run with Node.js
npm start

# Or build and run with Docker
docker build -t eb-docker-demo .
docker run --rm -p 8080:8080 eb-docker-demo
```

Open `http://localhost:8080`.

## Upload to AWS Elastic Beanstalk

### Option 1: Elastic Beanstalk Web Console (ZIP upload)

1. Create a deployment zip containing the project files (at the root of the zip, **not** inside a subfolder):
   ```bash
   zip -r eb-docker-demo.zip Dockerfile .dockerignore package.json server.js
   ```
2. Open **AWS Console → Elastic Beanstalk → Create application**.
3. Under **Platform**, choose **Docker** (Docker running on 64bit Amazon Linux 2023).
4. Under **Application code**, select **Upload your code** and upload `eb-docker-demo.zip`.
5. Click **Create application** (or **Configure more options** if you want to set instance type / health check path `/health`).
6. Once the environment health turns **Ok**, click the environment domain URL to view the app.

### Option 2: AWS CLI (S3 + Elastic Beanstalk)

```bash
zip -r eb-docker-demo.zip Dockerfile .dockerignore package.json server.js

# 1. Create the application (first time only)
aws elasticbeanstalk create-application --application-name eb-docker-demo

# 2. Upload the zip to an S3 bucket in the same region
aws s3 cp eb-docker-demo.zip s3://<YOUR-BUCKET>/eb-docker-demo-v1.zip

# 3. Register the application version
aws elasticbeanstalk create-application-version \
  --application-name eb-docker-demo \
  --version-label v1 \
  --source-bundle S3Bucket="<YOUR-BUCKET>",S3Key="eb-docker-demo-v1.zip"

# 4. Create or update the environment
aws elasticbeanstalk create-environment \
  --application-name eb-docker-demo \
  --environment-name eb-docker-demo-env \
  --solution-stack-name "64bit Amazon Linux 2023 v4.x.x running Docker" \
  --version-label v1
```

> To find the exact latest Docker solution stack name in your region, run:
> `aws elasticbeanstalk list-available-solution-stacks --query "SolutionStacks[?contains(@, 'Docker')]" --output table`

### Option 3: Elastic Beanstalk CLI (`eb`)

```bash
pip install awsebcli
eb init -p docker eb-docker-demo
eb create eb-docker-demo-env
eb open
```

For subsequent updates, run `eb deploy`.

## Deploy via AWS CodePipeline (GitHub → Elastic Beanstalk)

This repository includes [buildspec.yml](buildspec.yml) and a root [Dockerfile](Dockerfile), so you can connect `amdadul1994/codepipelineapp` (`main` branch) to Elastic Beanstalk using AWS CodePipeline.

### Prerequisites

1. Commit and push the project files to GitHub (`main` branch).
2. Create an Elastic Beanstalk **Application** and **Environment** using the **Docker** platform first (either with the initial ZIP upload or sample application).

### Pipeline Setup in AWS Console

1. Open **AWS Console → CodePipeline → Create pipeline**.
2. **Pipeline settings**:
   - Name: `codepipelineapp-eb-pipeline`
   - Service role: **New service role**
3. **Source stage**:
   - Source provider: **GitHub (via GitHub App)** (recommended; replaces legacy OAuth v1)
   - Click **Connect to GitHub** to authorize AWS CodeConnections (one-time setup)
   - Repository name: `amdadul1994/codepipelineapp`
   - Default branch: `main`
   - Detection options: **Start the pipeline on source code change** (checked)
4. **Build stage (Recommended — runs tests via `buildspec.yml`)**:
   - Build provider: **AWS CodeBuild** → **Create project**
   - Environment: Managed image → **Amazon Linux** / **Standard** (`aws/codebuild/amazonlinux-x86_64-standard:5.0` or Ubuntu `standard:7.0`)
   - Buildspec: **Use a buildspec file** (uses `buildspec.yml` in the repo root)
   - *(Optional: You can click **Skip build stage** to deploy `SourceArtifact` directly to Elastic Beanstalk without running tests first.)*
5. **Deploy stage**:
   - Deploy provider: **AWS Elastic Beanstalk**
   - Region: your EB environment's region
   - Application name: your Elastic Beanstalk application name
   - Environment name: your Elastic Beanstalk environment name
6. Click **Create pipeline**. CodePipeline will pull `main`, run `node --test test.js` in CodeBuild, and deploy the bundle to Elastic Beanstalk automatically on every `git push` to `main`.

