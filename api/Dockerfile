FROM python:3.11.14-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn

COPY . .

EXPOSE 8000

ENTRYPOINT ["sh", "entrypoint.sh"]