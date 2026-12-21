#!/bin/bash
# Reduce the application database user to the four privileges the app needs.
#
# The MySQL image creates MYSQL_USER with ALL privileges on MYSQL_DATABASE
# before running the files in /docker-entrypoint-initdb.d. This script removes
# those privileges and grants only SELECT, INSERT, UPDATE and DELETE, so the
# app cannot DROP, ALTER or GRANT.
#
# It reads the same env vars the MySQL image used to create the user, so no
# password is stored in this file.

set -e

mysql --protocol=socket -uroot -p"${MYSQL_ROOT_PASSWORD}" <<-EOSQL
REVOKE ALL PRIVILEGES, GRANT OPTION FROM '${MYSQL_USER}'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON \`${MYSQL_DATABASE}\`.* TO '${MYSQL_USER}'@'%';
FLUSH PRIVILEGES;
EOSQL
