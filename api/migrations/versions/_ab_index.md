## 39f0a9b23df5_initial_users_table
- **Implementation:** 39f0a9b23df5_initial_users_table
- **Summary:** Alembic migration that creates the initial `users` table
- **Dependencies:**
  - api/src/models/user.ab
  - api/src/core/database.ab

## 3a309b7061ff_move_selected_repo_to_spaces
- **Implementation:** 3a309b7061ff_move_selected_repo_to_spaces
- **Summary:** Alembic migration dropping selected_repository from users table
- **Dependencies:**
  - api/migrations/versions/68cd675ca22d_add_space_id_to_specs.ab

## 68cd675ca22d_add_space_id_to_specs
- **Implementation:** 68cd675ca22d_add_space_id_to_specs
- **Summary:** Alembic migration adding space_id to specs table
- **Dependencies:**
  - api/migrations/versions/802b3947e431_create_spaces_and_members.ab

## 6acdf9813027_create_runs_and_run_specs_tables
- **Implementation:** 6acdf9813027_create_runs_and_run_specs_tables
- **Summary:** Alembic migration creating the runs and run_specs tables
- **Dependencies:**
  - api/migrations/versions/3a309b7061ff_move_selected_repo_to_spaces.ab

## 802b3947e431_create_spaces_and_members
- **Implementation:** 802b3947e431_create_spaces_and_members
- **Summary:** Alembic migration creating spaces and space_members tables
- **Dependencies:**
  - api/migrations/versions/add_branch_name_to_specs.ab

## a1b2c3d4e5f6_create_specs_table
- **Implementation:** a1b2c3d4e5f6_create_specs_table
- **Summary:** Alembic migration that creates the specs table
- **Dependencies:**
  - api/migrations/versions/b2c3d4e5f6g7_add_github_fields_to_users.ab
  - api/src/models/spec.ab

## add_branch_name_to_specs
- **Implementation:** add_branch_name_to_specs
- **Summary:** Alembic migration to add branch_name column to specs table
- **Dependencies:**
  - api/src/models/spec.ab

## add_depends_on_spec_id_to_runs
- **Implementation:** add_depends_on_spec_id_to_runs
- **Summary:** Alembic migration adding depends_on_spec_id column to the runs table
- **Dependencies:**
  - api/migrations/versions/6acdf9813027_create_runs_and_run_specs_tables.ab

## fe8fcb9085d5_add_github_fields_to_users
- **Implementation:** fe8fcb9085d5_add_github_fields_to_users
- **Summary:** Alembic migration adding GitHub OAuth and repository selection fields to the users table
- **Dependencies:**
  - api/migrations/versions/39f0a9b23df5_initial_users_table.ab
