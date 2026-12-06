import io
import os
import json
import base64
import torch
import torchvision.transforms as transforms
import torchvision.models as models
from PIL import Image

CLASSES = [
    'AnnualCrop', 'Forest', 'HerbaceousVegetation', 'Highway',
    'Industrial', 'Pasture', 'PermanentCrop', 'Residential',
    'River', 'SeaLake'
]

TRANSFORM = transforms.Compose([
    transforms.Resize((64, 64)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

def model_fn(model_dir):
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    model = models.resnet18()
    model.fc = torch.nn.Linear(model.fc.in_features, len(CLASSES))
    model_path = os.path.join(model_dir, 'eurosat_resnet18.pth')
    model.load_state_dict(torch.load(model_path, map_location=device))
    model.to(device)
    model.eval()
    return model

def input_fn(request_body, request_content_type):
    if request_content_type == 'application/json':
        data = json.loads(request_body)
        img_bytes = base64.b64decode(data['image'])
    else:
        img_bytes = request_body

    img = Image.open(io.BytesIO(img_bytes)).convert('RGB')
    return TRANSFORM(img).unsqueeze(0)

def predict_fn(input_data, model):
    device = next(model.parameters()).device
    with torch.no_grad():
        outputs = model(input_data.to(device))
        probs = torch.softmax(outputs, dim=1)[0]
        top_probs, top_idxs = torch.topk(probs, 3)

    return {
        "prediction": CLASSES[top_idxs[0].item()],
        "confidence": round(float(top_probs[0].item()) * 100, 2),
        "top3": [
            {"class": CLASSES[idx.item()], "confidence": round(float(prob.item()) * 100, 2)}
            for prob, idx in zip(top_probs, top_idxs)
        ]
    }

def output_fn(prediction, response_content_type):
    return json.dumps(prediction), 'application/json'