use std::io::Write;
use std::process::{Command, Stdio};

fn sample_pdf() -> &'static [u8] {
    static PDF: std::sync::OnceLock<Vec<u8>> = std::sync::OnceLock::new();
    PDF.get_or_init(|| renderer::generate_pdf(include_bytes!("../../cv.json")).unwrap())
}

fn inspect(pdf: &[u8], tool: &str, args: &[&str]) -> String {
    let mut child = Command::new(tool)
        .args(args)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    child.stdin.take().unwrap().write_all(pdf).unwrap();
    let out = child.wait_with_output().unwrap();
    assert!(out.status.success());
    String::from_utf8(out.stdout).unwrap()
}

fn text() -> String {
    inspect(sample_pdf(), "pdftotext", &["-", "-"])
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

#[test]
fn reference_header() {
    assert!(text().starts_with("Alex Morgan alex.morgan@example.com | linkedin.com/in/alex-morgan-example | github.com/alex-example"));
    let pdf = sample_pdf();
    assert!(inspect(pdf, "pdffonts", &["-"]).contains("LiberationSans"));
    assert!(inspect(pdf, "pdfinfo", &["-"]).contains("(A4)"));
}

#[test]
fn renders_summary() {
    let output = text();
    assert!(
        output.contains("SUMMARY Software engineer building tools for transport planners"),
        "{output}"
    );
}

#[test]
fn renders_education() {
    let output = text();
    assert!(
        output.contains("EDUCATION University of Bristol"),
        "{output}"
    );
    assert!(output.contains("Sep 2019 – Jun 2022"), "{output}");
    assert!(output.contains("BSc Computer Science"), "{output}");
    assert!(output.contains("Compared three methods"), "{output}");
}

#[test]
fn renders_roles() {
    let output = text();
    assert!(
        output.contains("WORK EXPERIENCE Software Engineer"),
        "{output}"
    );
    assert!(output.contains("Jul 2022 – Present"), "{output}");
    assert!(output.contains("Northbank Logistics"), "{output}");
    assert!(output.contains("Bristol, UK"), "{output}");
    assert!(
        output.contains("EXTRACURRICULAR / VOLUNTEERING Volunteer Ride Coordinator"),
        "{output}"
    );
    assert!(output.contains("Mar 2023 – Oct 2025"), "{output}");
}

#[test]
fn renders_projects() {
    let output = text();
    assert!(output.contains("PROJECTS Rail Delay Explorer"), "{output}");
    assert!(
        output.contains("Rust, Axum, SQLite, JavaScript"),
        "{output}"
    );
    assert!(
        output.contains("Project Link: github.com/alex-example/rail-delay"),
        "{output}"
    );
}

#[test]
fn renders_publications() {
    let output = text();
    assert!(
        output.contains("PUBLICATIONS Forecasting Delays on Regional Rail Routes"),
        "{output}"
    );
    assert!(output.contains("Nov 2023"), "{output}");
    assert!(
        output.contains("Alex Morgan, Sam Rivera, Priya Chen"),
        "{output}"
    );
    assert!(
        output.contains("Journal of Regional Transport Data"),
        "{output}"
    );
    assert!(
        output.contains("Publication Link: example.org/publications/rail-delays"),
        "{output}"
    );
}

#[test]
fn renders_distinctions() {
    let output = text();
    assert!(
        output.contains("CERTIFICATIONS Certificate in Transport Data Analysis"),
        "{output}"
    );
    assert!(output.contains("Mar 2024"), "{output}");
    assert!(
        output.contains("Westbridge Institute of Transport"),
        "{output}"
    );
    assert!(
        output.contains("AWARDS / HONOURS Community Mobility Award"),
        "{output}"
    );
    assert!(output.contains("Sep 2025"), "{output}");
    assert!(output.contains("Avon Cycling Forum"), "{output}");
    assert!(output.contains("Recognised for creating"), "{output}");
}

#[test]
fn renders_skills() {
    let output = text();
    assert!(
        output.contains("SKILLS Programming Languages: Rust, Python, JavaScript, SQL"),
        "{output}"
    );
    assert!(
        output.contains("Technologies: SQLite, Axum, Docker, Git, Linux"),
        "{output}"
    );
    assert!(
        output.contains("Languages: English (native), Spanish"),
        "{output}"
    );
}

#[test]
fn generate_pdf_from_json() {
    let pdf = renderer::generate_pdf(include_bytes!("../../cv.json")).unwrap();
    assert!(pdf.starts_with(b"%PDF-"));
    let rendered = inspect(&pdf, "pdftotext", &["-", "-"]);
    assert_eq!(
        rendered,
        inspect(include_bytes!("../../cv.pdf"), "pdftotext", &["-", "-"]),
    );
    let urls = inspect(&pdf, "pdfinfo", &["-url", "-"]);
    for link in [
        "mailto:alex.morgan@example.com",
        "https://github.com/alex-example/rail-delay",
        "https://example.org/publications/rail-delays",
    ] {
        assert!(urls.contains(link));
    }
    assert!(renderer::generate_pdf(b"{").is_err());
    let input = br#"{"header":{"name":" "},"sections":[]}"#;
    assert!(renderer::generate_pdf(input).is_err());
}

#[test]
fn cv_content_is_literal_and_cannot_set_mail_headers() {
    let message = r#""λ café" #panic("oops") \ *bold* [test] $1 & 2"#;
    let mut input = serde_json::json!({
       "header":{"name":"Zoë Example"},
       "sections":[{"type":"summary","entries":[{"text":message}]}]
    });
    let pdf = renderer::generate_pdf(&serde_json::to_vec(&input).unwrap()).unwrap();
    let output = inspect(&pdf, "pdftotext", &["-", "-"]);
    assert!(
        output.contains("Zoë Example") && output.contains(message),
        "{output}"
    );
    input["header"]["email"] = serde_json::json!("user@example.com?subject=unexpected");
    assert!(matches!(
        renderer::generate_pdf(&serde_json::to_vec(&input).unwrap()),
        Err(renderer::CvError::Invalid(_))
    ));
}

#[test]
fn pages_keep_all_entries_and_omit_empty_sections() {
    let entries: Vec<_> = (0..80)
        .map(|i| {
            serde_json::json!({
                "name": format!("Course {i:02} on sustainable transport modelling and regional commuting patterns in large metropolitan areas"),
                "institution": "Westbridge Institute",
                "date": "2025-10"
            })
        })
        .collect();
    let input = serde_json::json!({
        "header": {"name": "Alex Morgan"},
        "sections": [
            {"type": "projects", "entries": []},
            {"type": "certifications", "entries": entries},
            {"type": "education", "entries": [{
                "institution": "Westbridge",
                "qualification": "Certificate",
                "start": "2026-01",
                "end": null,
                "summary": "Part time",
                "bullets": []
            }]}
        ]
    });
    let pdf = renderer::generate_pdf(&serde_json::to_vec(&input).unwrap()).unwrap();
    let output = inspect(&pdf, "pdftotext", &["-", "-"]);
    assert!(output.matches('\u{c}').count() > 1);
    assert_eq!(output.matches("Westbridge Institute").count(), 80);
    assert!(output.find("Course 00").unwrap() < output.find("Course 79").unwrap());
    assert!(output.contains("Part time") && !output.contains("PROJECTS") && !output.contains('|'));
}

#[test]
fn sample_fits_one_page() {
    assert_eq!(
        inspect(sample_pdf(), "pdftotext", &["-", "-"])
            .matches('\u{c}')
            .count(),
        1
    );
}

#[test]
fn generates_pdf_without_typst_on_path() {
    const CHILD: &str = "CV_BUILDER_TEST_WITHOUT_TYPST";
    if std::env::var_os(CHILD).is_some() {
        let pdf = renderer::generate_pdf(include_bytes!("../../cv.json")).unwrap();
        assert!(pdf.starts_with(b"%PDF-"));
        return;
    }

    let output = Command::new(std::env::current_exe().unwrap())
        .args([
            "--exact",
            "generates_pdf_without_typst_on_path",
            "--nocapture",
        ])
        .env(CHILD, "1")
        .env("PATH", "")
        .output()
        .unwrap();
    assert!(
        output.status.success(),
        "{}\n{}",
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    );
}
