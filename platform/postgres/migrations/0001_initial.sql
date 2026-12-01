CREATE SCHEMA IF NOT EXISTS platform;

CREATE SCHEMA IF NOT EXISTS submissions;

CREATE SCHEMA IF NOT EXISTS journal;

CREATE TABLE platform.schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE platform.principals (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), issuer text NOT NULL, subject text NOT NULL, email text NOT NULL, enabled boolean NOT NULL DEFAULT true, UNIQUE(issuer,subject));

CREATE TABLE platform.role_assignments (principal_id uuid NOT NULL REFERENCES platform.principals(id), role text NOT NULL, PRIMARY KEY(principal_id,role));

CREATE TABLE platform.documents (slug text PRIMARY KEY, title text NOT NULL, draft_revision uuid, published_revision uuid, created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE platform.document_revisions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL REFERENCES platform.documents(slug), content jsonb NOT NULL CHECK(jsonb_typeof(content)='object'), actor text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(slug,id));

ALTER TABLE platform.documents ADD FOREIGN KEY(slug,draft_revision) REFERENCES platform.document_revisions(slug,id), ADD FOREIGN KEY(slug,published_revision) REFERENCES platform.document_revisions(slug,id);

CREATE INDEX ON platform.document_revisions(slug,created_at DESC);

CREATE TABLE platform.settings (key text PRIMARY KEY,value jsonb NOT NULL);

CREATE TABLE platform.audit_events (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, occurred_at timestamptz NOT NULL DEFAULT now(), actor text NOT NULL, action text NOT NULL, object_id text NOT NULL, detail jsonb NOT NULL DEFAULT '{}'::jsonb);

CREATE TABLE submissions.intake (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, submitted_at timestamptz NOT NULL DEFAULT now(), recipient text NOT NULL, name text NOT NULL DEFAULT '', email text NOT NULL DEFAULT '', topic text NOT NULL, message text NOT NULL, user_agent text NOT NULL DEFAULT '', remote_address inet, email_status text NOT NULL DEFAULT 'pending' CHECK(email_status IN ('not_requested','pending','sent','failed')), email_message_id text, email_sent_at timestamptz, review_status text NOT NULL DEFAULT 'new' CHECK(review_status IN ('new','reviewed','resolved')));

CREATE INDEX ON submissions.intake(submitted_at DESC);

CREATE TABLE submissions.suggestions (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, submitted_at timestamptz NOT NULL DEFAULT now(), type text NOT NULL DEFAULT 'suggest' CHECK(type IN ('suggest','correct')), org_name text NOT NULL DEFAULT '', description text NOT NULL DEFAULT '', url text NOT NULL DEFAULT '', category text NOT NULL DEFAULT '', urgent boolean NOT NULL DEFAULT false, submitter_name text NOT NULL DEFAULT '', submitter_contact text NOT NULL DEFAULT '', translation_contribution text NOT NULL DEFAULT '', user_agent text NOT NULL DEFAULT '', remote_address inet, review_status text NOT NULL DEFAULT 'new' CHECK(review_status IN ('new','reviewed','resolved')));

CREATE INDEX ON submissions.suggestions(submitted_at DESC);

CREATE TABLE journal.workspaces (workspace_hash text PRIMARY KEY, public_key_jwk jsonb NOT NULL, owner_identity text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), last_seen_at timestamptz);

CREATE TABLE journal.auth_requests (workspace_hash text NOT NULL REFERENCES journal.workspaces(workspace_hash), request_id text NOT NULL, request_timestamp timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(workspace_hash,request_id));

CREATE INDEX ON journal.auth_requests(created_at);

CREATE TABLE journal.records (workspace_hash text NOT NULL REFERENCES journal.workspaces(workspace_hash), record_id text NOT NULL, saved_at timestamptz NOT NULL, entry_hash text NOT NULL, previous_hash text NOT NULL, iv text NOT NULL, ciphertext text NOT NULL, idempotency_key text NOT NULL, body_sha256 text NOT NULL, paper_copy_sha256 text NOT NULL, access_identity text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(workspace_hash,record_id), UNIQUE(workspace_hash,idempotency_key), UNIQUE(workspace_hash,previous_hash));

CREATE INDEX ON journal.records(workspace_hash,saved_at DESC);

INSERT INTO platform.settings VALUES ('maintenance','true'::jsonb);

INSERT INTO platform.documents(slug,title) VALUES ('identity','Corporate identity');

INSERT INTO platform.document_revisions(id,slug,content,actor) VALUES ('00000000-0000-4000-8000-000000000001','identity','{"motto":"for the commons","purpose":"to advance the capacity of the commons via expansion of the capabilities to equitably influence institutions","vision":"A society in which the institutions that shape people’s lives are accessible to their participation, responsive to their influence, and accountable for their impacts; where institutional responsibility and constituent authority operate reciprocally, the means of participation are equitably accessible, and the measures of institutional impact are applied without regard to privilege or standing.","mission":"To develop, advance, and disseminate the intellectual, technical, and institutional capabilities through which people understand, participate in, evaluate, and shape institutions and equitably exercise constituent authority; and to strengthen the capabilities of institutions to serve the commons, effectively fulfill their responsibilities, and remain accountable for their impacts.","byline":"Equity of means. Equality of measures.","tagline":"Down through systems. Up through people.","doctrine1":"Equity of means – lack of privilege is not lack of access.","doctrine2":"Equality of measures – impacts are judged on their own merits, not the standing of those responsible.","doctrine3":"Institutions bear responsibility down through systems for making the means of participation accessible.","doctrine4":"Authority rises up through people who question, evaluate, and hold those institutions accountable."}'::jsonb,'initial import');

UPDATE platform.documents SET draft_revision='00000000-0000-4000-8000-000000000001',published_revision='00000000-0000-4000-8000-000000000001' WHERE slug='identity';

INSERT INTO platform.schema_migrations(version) VALUES ('0001');
