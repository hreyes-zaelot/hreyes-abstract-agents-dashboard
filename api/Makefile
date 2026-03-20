.PHONY: install lint test typecheck all

install:
	pip install \
		"flask>=3.0.0" \
		"pydantic>=2.9.0" \
		"pytest>=8.3.0" \
		"ruff>=0.6.0" \
		"mypy>=1.11.0" \
		"flake8>=7.1.0" \
		"black>=26.1.0"

lint:
	ruff check .
	flake8 .
	black --check .

typecheck:
	mypy .

test:
	pytest

all: install lint typecheck test