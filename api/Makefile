.PHONY: install install-dev lint test typecheck all

VENV := .venv
PIP := $(VENV)/bin/pip
PYTHON := $(VENV)/bin/python

$(VENV):
	python -m venv $(VENV)

install: $(VENV)
	$(PIP) install .

install-dev: install
	$(PIP) install \
		"pytest>=8.3.0" \
		"ruff>=0.6.0" \
		"mypy>=1.11.0" \
		"flake8>=7.1.0" \
		"black>=26.1.0"

lint:
	$(VENV)/bin/ruff check .
	$(VENV)/bin/flake8 .
	$(VENV)/bin/black --check .

typecheck:
	$(VENV)/bin/mypy .

test:
	$(VENV)/bin/pytest

all: install-dev lint typecheck test