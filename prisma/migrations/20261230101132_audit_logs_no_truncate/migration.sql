-- Block TRUNCATE on the append-only audit log (UPDATE/DELETE are already blocked)
CREATE TRIGGER audit_logs_no_truncate
BEFORE TRUNCATE ON "audit_logs"
FOR EACH STATEMENT EXECUTE FUNCTION audit_logs_immutable();