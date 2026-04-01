---
id: if-01-base-infra
sort: 19
depends_on: run-05-standards-review-and-fixes
---

Deploy a full-stack infrastructure with separate frontend and backend App Runner services, shared Aurora database, VPC networking, and Secrets Manager:

1. VPC networking:
   - CIDR block: 10.10.0.0/16
   - 2 public subnets across 2 AZs (us-east-1a, us-east-1b)
   - 2 private subnets across 2 AZs (for Aurora and App Runner VPC connectors)
   - NAT gateway for private subnet outbound access
   - Internet gateway for public subnets
   - Security group for App Runner VPC connector (egress to Aurora on port 5432)
   - Security group for Aurora (ingress from App Runner security group on port 5432)

2. Secrets Manager:
   - Store the Aurora master password as a secret
   - Secret name pattern: {project_name}-db-password-{environment}

3. RDS Aurora (Serverless v2):
   - Engine: PostgreSQL 17.4
   - Serverless v2 scaling: min 0.5 ACU, max 2.0 ACU (dev); min 1.0 ACU, max 16.0 ACU (prod)
   - Deploy in private subnets
   - Master password fetched from Secrets Manager
   - Deletion protection: off for dev, on for prod
   - Database name: appdb
   - The backend API — Python should have connection with the RDS

4. App Runner (backend API — Python):
   - Source: GitHub repository via connection ARN
   - Set GitHub URL: https://github.com/hreyes-zaelot/abstract-agents-dashboard.git
   - Source directory: api/
   - Set Branch: main
   - Runtime: PYTHON_311
   - Build command: pip install .
   - Start command: python app.py
   - Port: 5000
   - Resources: 1 vCPU, 2 GB memory
   - Auto-scaling: min 1, max 3 instances
   - Health check: path /health, interval 10s
   - VPC connector attached to private subnets
   - Environment variables: DATABASE_URL from Aurora endpoint

5. App Runner (frontend — Next.js):
- Source: GitHub repository via connection ARN
   - Set GitHub URL: https://github.com/hreyes-zaelot/abstract-agents-dashboard.git
   - Source directory: web/
   - Set Branch: main
   - Runtime: NODEJS_22
   - Build command: npm install && npm run build
   - Start command: npm start
   - Port: 3000
   - Resources: 1 vCPU, 2 GB memory
   - Auto-scaling: min 1, max 3 instances
   - Health check: path /, interval 10s
   - Environment variables:
     - NEXT_PUBLIC_API_URL: backend service URL
     - NODE_ENV: production
   - Should have public access

   6. The backend API must accept cross-origin requests from the production frontend.
Currently CORS is hardcoded to localhost only, which blocks all browser requests
from the deployed frontend App Runner service.