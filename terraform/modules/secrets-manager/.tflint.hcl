# Child modules intentionally omit required_version and required_providers.
# These are declared in the root providers.tf — suppress the rules here.
rule "terraform_required_version" {
  enabled = false
}

rule "terraform_required_providers" {
  enabled = false
}
