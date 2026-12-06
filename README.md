# NINJA Vision (SHINOBI) — Land Cover Classification using Sentinel-2 RGB Image Patches

**Digital Egypt Pioneers Initiative (DEPI) — AWS Machine Learning Engineering Track**  
**Team:** NINJA Vision · **Supervisor:** Eng. Randa

An end-to-end deep transfer learning and serverless cloud pipeline that classifies Sentinel-2 satellite image patches into 10 land-cover categories, deployed as a globally distributed, real-time web application on **Amazon Web Services (AWS)**.

🔗 **Live Web Application (AWS CloudFront):** [https://d3dlntag98z0eq.cloudfront.net/](https://d3dlntag98z0eq.cloudfront.net/)  
🔗 **Dataset:** [EuroSAT RGB Dataset (Sentinel-2A)](https://github.com/phelber/EuroSAT)

---

## Table of Contents
- [Project Overview](#project-overview)
- [Dataset & Exploratory Data Analysis](#dataset--exploratory-data-analysis)
- [Model Architecture & Training](#model-architecture--training)
- [Evaluation Results & Error Analysis](#evaluation-results--error-analysis)
- [AWS Serverless Architecture](#aws-serverless-architecture)
- [Client-Side Input Guardrails](#client-side-input-guardrails)
- [Repository Structure](#repository-structure)
- [Setup & Running Locally](#setup--running-locally)
- [Team & Contributions](#team--contributions)

---

## Project Overview

Accurate land-cover monitoring traditionally requires specialized GIS desktop software (e.g., QGIS) and manual inspection of satellite imagery. **NINJA Vision (SHINOBI)** automates this workflow using computer vision and serverless cloud infrastructure.

A **ResNet-18** convolutional neural network pretrained on ImageNet was fine-tuned using **PyTorch** on **Amazon SageMaker** to classify $64 \times 64$ Sentinel-2 RGB satellite tiles into **10 land-cover classes** with **94.42% test accuracy**. The trained model is hosted on an **AWS SageMaker Serverless Inference Endpoint**, connected via an **AWS Lambda Function URL** backend to a custom interactive web interface distributed globally through **Amazon S3** and **Amazon CloudFront**.

**Target Use Cases in Egypt:**
- Urban expansion and residential growth monitoring.
- Agricultural land auditing and crop-type distinction.
- Water resource and Nile River / coastal boundary monitoring.
- Environmental and vegetation cover assessment.

---

## Dataset & Exploratory Data Analysis

**EuroSAT RGB** — a benchmark remote sensing dataset derived from **Sentinel-2A** satellite imagery across visible spectral bands (**B04 Red, B03 Green, B02 Blue**) at a **10 m/pixel** spatial resolution.

| Property | Value |
| :--- | :--- |
| **Total Images** | 27,000 |
| **Classes** | 10 Land-Cover Categories |
| **Image Resolution** | $64 \times 64$ pixels (Native $10\text{m/px}$ resolution) |
| **Color Mode** | RGB (Bands B04, B03, B02) |
| **Class Balance** | 2,000 – 3,000 images per class |
| **Corrupted Images** | 0 |

**10 Land-Cover Classes:**  
`AnnualCrop`, `Forest`, `HerbaceousVegetation`, `Highway`, `Industrial`, `Pasture`, `PermanentCrop`, `Residential`, `River`, `SeaLake`

**Dataset Splitting & Preprocessing:**
- **Stratified Split:** 70% Training (**18,900** images) / 15% Validation (**4,050** images) / 15% Unseen Test Set (**4,050** images), preserving exact class proportions across all splits.
- **Native Resolution Preservation:** Maintained $64 \times 64$ dimensions without upsampling to prevent interpolation artifacts and preserve crisp spatial boundaries.
- **Standardization & Augmentation:** Applied channel-wise ImageNet normalization (`mean=[0.485, 0.456, 0.406]`, `std=[0.229, 0.224, 0.225]`) along with random horizontal/vertical flips and rotations during training.

---

## Model Architecture & Training

- **Framework:** PyTorch & Torchvision
- **Backbone:** **ResNet-18** (Pretrained on ImageNet-1K)
- **Training Environment:** Amazon SageMaker (JupyterLab Space)

```text
Input Sentinel-2 RGB Patch (3 × 64 × 64)
    └── ResNet-18 Convolutional Backbone (Pretrained Residual Blocks)
          └── Global Average Pooling (512-d Feature Vector)
                └── Fully Connected Layer: Linear(512 → 10)
                      └── Softmax Probability Distribution (Top-3 Predictions)



## Evaluation Results & Error Analysis

Evaluated on the strictly held-out **Test Set (4,050 unseen Sentinel-2 patches)**:

| Metric | Score |
| :--- | :--- |
| **Overall Test Accuracy** | **94.42%** |
| **Weighted Precision** | **94.97%** |
| **Weighted Recall** | **94.42%** |
| **Weighted F1-Score** | **94.37%** |

**Key Error Analysis Insights (Confusion Matrix):**
- High separability is achieved across distinct structural and spectral classes such as `SeaLake`, `Forest`, `Residential`, and `Industrial`.
- Minor inter-class confusion occurs primarily between **`HerbaceousVegetation`** and **`PermanentCrop`**, which is an expected physical phenomenon in 3-band RGB imagery due to overlapping chlorophyll reflectance profiles in the absence of Near-Infrared (NIR / B08) bands.

---

## AWS Serverless Architecture

The entire inference and hosting pipeline is built on **AWS Serverless** services for high availability, HTTPS security, and zero idle compute cost:

```text
[User Browser]
      │
      ├──► (1) GET Static Web App ──► [Amazon CloudFront CDN] ──► [Amazon S3 Web Bucket]
      │
      ├──► (2) Client-Side Validation (HTML5 Canvas Guardrails)
      │
      └──► (3) POST Base64 Image ───► [AWS Lambda Function URL] ──► [Amazon SageMaker Serverless Endpoint]
                                                                            └──► (ResNet-18 PyTorch Inference)
