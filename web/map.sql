create table kt_web.project_maps(project text primary key, body text not null);
create table kt_web.project_grants(project text primary key, digest text not null, sha text not null, expires bigint not null);
grant select,insert,update on kt_web.project_maps,kt_web.project_grants to kt_web_runtime;
