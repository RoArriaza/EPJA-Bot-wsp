"""Pruebas SQL locales; no abre bases remotas ni usa datos reales."""
from pathlib import Path
import sqlite3, re
root=Path(__file__).resolve().parents[1]
conn=sqlite3.connect(":memory:")
conn.executescript((root/"sql/schema.sql").read_text())
assert conn.execute("PRAGMA foreign_keys").fetchone()[0]==1
tables={x[0] for x in conn.execute("select name from sqlite_master where type='table'")}
assert tables==set("sessions processed quotas human_threads human_messages human_auth_sessions human_login_limits human_push_device report_daily".split()), tables
# Comprueba que los nombres de tablas, columnas y restricciones coinciden con las
# sentencias preparadas estáticas del Worker; no ejecuta las operaciones.
source=(root/"src/worker.mjs").read_text()
matches=re.findall(r'env\.DB\.prepare\((["\'])(.*?)(?<!\\)\1\)',source,re.S)
n=0
for quote,sql in matches:
    if "'+column+'" in sql or '"+column+"' in sql: continue
    sql=sql.replace("\\'","'").replace('\\"','"')
    conn.execute("EXPLAIN "+sql,[None]*sql.count("?"))
    n+=1
# Consulta push con columna interpolada: comprobar las dos variantes.
for col in ("last_request","last_message"):
    conn.execute("EXPLAIN UPDATE human_push_device SET "+col+"=? WHERE slot=1 AND owner_hash=? AND endpoint_hash=? AND expires_at>? AND "+col+"<=?",[None]*5)
conn.execute("INSERT INTO human_threads (id,contact_hash,phone_enc,created_at,last_inbound,expires_at,updated_at) VALUES ('t','h','enc',0,0,1,0)")
conn.execute("INSERT INTO human_messages (id,thread_id,direction,body_enc,at,status) VALUES ('m','t','in','enc',0,'received')")
conn.execute("DELETE FROM human_threads WHERE id='t'")
assert conn.execute("SELECT COUNT(*) FROM human_messages").fetchone()[0]==0
print(f"OK: 9 tablas, {n} sentencias estáticas verificadas y cascada de eliminación.")
