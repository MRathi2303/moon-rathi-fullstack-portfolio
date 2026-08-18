insert into profile (id, resume_url, resume_filename)
values (1, '#', 'Moon_Rathi_Resume.pdf')
on conflict (id) do nothing;

insert into site_content (id, html) values
('edit-hero-name', 'Moon&nbsp;Rathi'),
('edit-hero-title', '— Cloud Computing &amp; DevOps Enthusiast'),
('edit-hero-bio', 'B.Tech CS student specializing in Cloud Computing with hands-on experience building cloud-native applications and automated infrastructure on <b>AWS</b>. Experienced in <b>CI/CD pipelines</b> and <b>Infrastructure as Code</b>—eager to build secure, scalable, production-ready systems.'),
('edit-about-text', 'I learned AWS primarily through hands-on projects — designing and deploying cloud infrastructure while gaining practical experience with <b>Terraform, Docker, GitHub Actions,</b> and <b>Linux</b>. I focus on building robust, automated pipelines and managing infrastructure securely.'),
('edit-about-role', 'Cloud Computing / DevOps'),
('edit-about-focus', 'AWS · IaC · CI/CD · Automation'),
('edit-about-uni', 'IILM University, Greater Noida'),
('edit-about-loc', 'Greater Noida, IN · Remote OK'),
('edit-about-status', '🟢 open to work'),
('edit-edu-degree', 'B.Tech — Computer Science &amp; Engineering'),
('edit-edu-date', 'Aug 2023 – Present'),
('edit-edu-inst', 'IILM University · Greater Noida, IN'),
('edit-edu-spec', 'Cloud Computing'),
('edit-edu-gpa', '8.07 / 10.0'),
('edit-skills-more', '# also: CloudWatch · Auto Scaling · IAM · SES · OIDC · Trivy · Kubernetes · AWS Bedrock'),
('edit-status-text', '🟢 Active — Open to full-time DevOps / Cloud roles &amp; internships'),
('edit-response-text', '&lt; 24 hours typical turnaround'),
('edit-timezone-text', 'IST (UTC +5:30) · Remote-first preferred'),
('edit-preferred-text', 'Infrastructure · CI/CD · Cloud-native · Automation'),
('edit-email-link', 'moonrathi111@gmail.com'),
('edit-linkedin-link', 'linkedin.com/in/moon-rathi'),
('edit-github-link', 'github.com/MRathi2303'),
('edit-resume-filename', 'Moon_Rathi_Resume.pdf')
on conflict (id) do nothing;

insert into projects (name, description, url, live_url, technologies, featured, sort_order)
select * from (values
('3-Tier AWS Architecture with Terraform', 'High-availability 3-tier AWS architecture with modular Terraform across two AZs. Security-first routing via ALB → private EC2 → private RDS. Remote state management.', 'https://github.com/MRathi2303', null, array['AWS','Terraform','EC2','ALB','RDS','Linux'], true, 1),
('Serverless Receipt Processor', 'Event-driven pipeline: S3 upload → Lambda → ECS Fargate (Dockerized Python) → DynamoDB + SES notification. Scale-to-zero cost model, CloudWatch monitoring.', 'https://github.com/MRathi2303', null, array['S3','Lambda','ECS Fargate','DynamoDB','Python','Docker'], true, 2),
('AI-Assisted DevOps Utility', 'Auto-detects project stack → generates Dockerfiles via AWS Bedrock AI → CI/CD pipeline with GitHub Actions, OIDC auth, and Trivy vulnerability scanning at every stage.', 'https://github.com/MRathi2303', null, array['AWS Bedrock','GitHub Actions','Python','Docker','Trivy'], true, 3)
) as v(name,description,url,live_url,technologies,featured,sort_order)
where not exists (select 1 from projects);

insert into certificates (name, issuer, issued_on, credential_id, credential_url, icon, sort_order)
select * from (values
('Cloud Foundations', 'AWS Academy', '2026-04-01'::date, 'AWS-ACAD-884920', 'https://aws.amazon.com/training/awsacademy/', '☁️', 1),
('100 Days of Cloud (AWS)', 'KodeKloud', '2026-04-01'::date, 'KK-100CLOUD-4921', 'https://kodekloud.com', '🏅', 2),
('Kubernetes Level 1 Certification', 'KodeKloud', '2026-04-01'::date, 'KK-K8S-LVL1-3019', 'https://kodekloud.com', '🚢', 3)
) as v(name,issuer,issued_on,credential_id,credential_url,icon,sort_order)
where not exists (select 1 from certificates);
