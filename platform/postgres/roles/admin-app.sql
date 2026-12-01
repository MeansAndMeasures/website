-- Apply as database owner after creating the dedicated platform_admin_app role.
-- The initial Neon role grants are narrowed to the specific current capabilities.
BEGIN;
REVOKE INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA platform, submissions FROM platform_admin_app;
ALTER DEFAULT PRIVILEGES FOR ROLE platform_owner IN SCHEMA platform, submissions REVOKE INSERT, UPDATE, DELETE ON TABLES FROM platform_admin_app;
GRANT INSERT ON platform.document_revisions, platform.audit_events TO platform_admin_app;
GRANT UPDATE(draft_revision,published_revision) ON platform.documents TO platform_admin_app;
GRANT UPDATE(review_status) ON submissions.intake, submissions.suggestions TO platform_admin_app;
COMMIT;
