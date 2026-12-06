# NINJA Vision (SHINOBI) — Land Cover Classification using Sentinel-2 RGB Image Patches

**Digital Egypt Pioneers Initiative (DEPI) — AWS Machine Learning Engineering Track**  
**Team:** NINJA Vision · **Supervisor:** Eng. Randa

An end-to-end deep transfer learning and serverless cloud pipeline that classifies Sentinel-2 satellite image patches into 10 land-cover categories, deployed as a globally distributed, real-time web application on **Amazon Web Services (AWS)**.

🔗 **Live Web Application (AWS CloudFront):** [https://d3dlntag98z0eq.cloudfront.net/](https://d3dlntag98z0eq.cloudfront.net/)  
🔗 **Dataset:** [EuroSAT RGB Dataset (Sentinel-2A)](https://github.com/phelber/EuroSAT)

---

## Project Overview

Accurate land-cover monitoring traditionally requires specialized GIS desktop software (e.g., QGIS) and manual inspection of satellite imagery. **NINJA Vision (SHINOBI)** automates this workflow using computer vision and serverless cloud infrastructure.

A **ResNet-18** convolutional neural network pretrained on ImageNet was fine-tuned using **PyTorch** on **Amazon SageMaker** to classify $64 \times 64$ Sentinel-2 RGB satellite tiles into **10 land-cover classes** with **94.42% test accuracy**. The trained model is hosted on an **AWS SageMaker Serverless Inference Endpoint**, connected via an **AWS Lambda Function URL** backend to a custom interactive web interface distributed globally through **Amazon S3** and **Amazon CloudFront**.

---

## Dataset & Model Performance

* **Dataset:** EuroSAT RGB (27,000 Sentinel-2A patches, $64 \times 64$ px, $10\text{m/px}$ resolution, 10 classes).
* **Data Split:** Stratified 70% Train (18,900) / 15% Validation (4,050) / 15% Unseen Test (4,050).
* **Architecture:** ResNet-18 (PyTorch Transfer Learning).

| Metric | Test Score |
| :--- | :--- |
| **Overall Accuracy** | **94.42%** |
| **Weighted Precision** | **94.97%** |
| **Weighted Recall** | **94.42%** |
| **Weighted F1-Score** | **94.37%** |

---

## AWS Serverless Architecture & Guardrails

* **Frontend Hosting:** Amazon S3 + Amazon CloudFront CDN (HTTPS).
* **Backend API:** AWS Lambda (Function URL) + IAM Roles.
* **ML Inference:** AWS SageMaker Serverless Endpoint (`ResNet-18`).
* **Input Guardrails:** HTML5 Canvas validation (`isLikelySatelliteTile`) + 45% confidence threshold to reject non-satellite images.

---

## Repository Structure

* `README.md` — Project documentation & results
* `notebooks/` — EuroSAT EDA & data splitting scripts
* `model/` — PyTorch training, evaluation, and SageMaker inference scripts
* `aws_backend/` — AWS Lambda proxy function
* `frontend/` — SHINOBI web app (`HTML/CSS/JS`) & Confusion Matrix
* `docs/` — Final report and presentation slides

---

## Team & Contributions

| Member | Role & Focus Area | Key Contributions |
| :--- | :--- | :--- |
| **Yassa Ayman Walaan** | **Team Leader · Cloud Backend & Integration** | Led project planning and delivery, configured **AWS IAM** roles, deployed **AWS Lambda Function URL** with CORS, and integrated the end-to-end cloud pipeline. |
| **Ahmed Mohamed Abdelrazik** | **Data Engineering & EDA** | Prepared the 27,000-image **EuroSAT** dataset, implemented stratified `70/15/15` split, and generated EDA charts. |
| **Mohamed Ehab** | **Deep Learning & Training** | Built the **ResNet-18** transfer learning model in PyTorch on **Amazon SageMaker** and tuned hyperparameters. |
| **Omar Emad** | **Evaluation & Deployment** | Evaluated test metrics (**94.42% accuracy**), analyzed Confusion Matrix, and deployed **SageMaker Serverless Endpoint**. |
| **Salah Hamed** | **Frontend, Guardrails & CDN** | Developed **SHINOBI** web UI, built **HTML5 Canvas** image validation, and deployed on **S3 + CloudFront**. |

**Supervisor:** Eng. Randa · **Program:** DEPI — AWS Machine Learning Engineering Track
