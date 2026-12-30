use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Cv {
    pub header: Header,
    pub sections: Vec<Section>,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(
    tag = "type",
    content = "entries",
    rename_all = "snake_case",
    deny_unknown_fields
)]
pub enum Section {
    Summary(Vec<Summary>),
    Education(Vec<Education>),
    Projects(Vec<Project>),
    Publications(Vec<Publication>),
    Certifications(Vec<Certification>),
    Awards(Vec<Award>),
    Skills(Vec<Skill>),
    WorkExperience(Vec<WorkExperience>),
    Volunteering(Vec<WorkExperience>),
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Header {
    pub name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub email: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub github: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub linkedin: Option<String>,
}

#[derive(Debug, PartialEq, Eq, PartialOrd, Ord, Deserialize, Serialize)]
#[serde(try_from = "String")]
pub struct Month(String);

impl TryFrom<String> for Month {
    type Error = &'static str;
    fn try_from(value: String) -> Result<Self, Self::Error> {
        let Some((year, month)) = value.split_once('-') else {
            return Err("expected YYYY-MM");
        };
        if year.len() != 4
            || year == "0000"
            || !year.bytes().all(|b| b.is_ascii_digit())
            || month.len() != 2
            || !month.bytes().all(|b| b.is_ascii_digit())
            || !("01"..="12").contains(&month)
        {
            return Err("expected YYYY-MM");
        }
        Ok(Self(value))
    }
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Summary {
    pub text: String,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Education {
    pub institution: String,
    pub qualification: String,
    pub start: Month,
    // Missing dates are errors. Only an explicit null means the entry is ongoing.
    #[serde(deserialize_with = "Deserialize::deserialize")]
    pub end: Option<Month>,
    pub summary: String,
    pub bullets: Vec<String>,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct WorkExperience {
    pub title: String,
    pub employer: String,
    pub location: String,
    pub start: Month,
    // Missing dates are errors. Only an explicit null means the entry is ongoing.
    #[serde(deserialize_with = "Deserialize::deserialize")]
    pub end: Option<Month>,
    pub summary: String,
    pub bullets: Vec<String>,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Project {
    pub name: String,
    pub stack: Vec<String>,
    pub summary: String,
    pub bullets: Vec<String>,
    pub github: String,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Publication {
    pub title: String,
    pub date: Month,
    pub authors: Vec<String>,
    pub journal: String,
    pub summary: String,
    pub bullets: Vec<String>,
    pub url: String,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Certification {
    pub name: String,
    pub date: Month,
    pub institution: String,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Award {
    pub name: String,
    pub date: Month,
    pub institution: String,
    pub summary: String,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Skill {
    pub category: String,
    pub skills: Vec<String>,
}

fn check_link(link: &str) -> Result<(), &'static str> {
    let uri = link
        .parse::<axum::http::Uri>()
        .map_err(|_| "invalid web address")?;
    if !matches!(uri.scheme_str(), Some("http" | "https")) || uri.host().is_none_or(str::is_empty) {
        return Err("expected an absolute HTTP or HTTPS link");
    }
    Ok(())
}

fn check_range(start: &Month, end: Option<&Month>) -> Result<(), &'static str> {
    if end.is_some_and(|end| end < start) {
        return Err("end precedes start");
    }
    Ok(())
}

fn check_email(email: &str) -> Result<(), &'static str> {
    if email.contains(char::is_whitespace)
        || email.contains(char::is_control)
        || email.contains(['?', '#', '%', '&'])
        || !email
            .split_once('@')
            .is_some_and(|(user, host)| !user.is_empty() && !host.is_empty() && !host.contains('@'))
    {
        return Err("invalid email address");
    }
    Ok(())
}

impl Cv {
    pub fn validate(&self) -> Result<(), &'static str> {
        let header = &self.header;
        if header.name.trim().is_empty() {
            return Err("missing name");
        }
        if let Some(email) = &header.email {
            check_email(email)?;
        }
        for url in header.github.iter().chain(&header.linkedin) {
            check_link(url)?;
        }
        for section in &self.sections {
            match section {
                Section::Education(entries) => {
                    for e in entries {
                        check_range(&e.start, e.end.as_ref())?;
                    }
                }
                Section::WorkExperience(entries) | Section::Volunteering(entries) => {
                    for e in entries {
                        check_range(&e.start, e.end.as_ref())?;
                    }
                }
                Section::Projects(entries) => {
                    for e in entries {
                        check_link(&e.github)?;
                    }
                }
                Section::Publications(entries) => {
                    for e in entries {
                        check_link(&e.url)?;
                    }
                }
                _ => {}
            }
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};

    #[test]
    fn ongoing_entries_require_an_explicit_null_end() {
        let mut cv = example();
        for section in cv["sections"].as_array_mut().unwrap() {
            let entry = section["entries"][0].as_object_mut().unwrap();
            if entry.remove("end").is_some() {
                assert!(
                    serde_json::from_value::<Section>(section.clone()).is_err(),
                    "{section}"
                );
            }
        }
    }

    #[test]
    fn invalid_payloads_are_rejected() {
        assert!(serde_json::from_str::<Cv>("{").is_err());
        for (path, value) in [
            ("/sections/0/type", json!("typo")),
            ("/sections/1/entries/0/start", json!("2026-01")),
            ("/sections/2/entries/0/end", json!("2020-01")),
            ("/sections/4/entries/0/end", json!("2020-01")),
            ("/sections/3/entries/0/github", json!("file:///etc/passwd")),
            ("/sections/5/entries/0/url", json!("javascript:alert(1)")),
            ("/header/github", json!("relative")),
            ("/header/email", json!("missing-at")),
            ("/header/name", json!(" ")),
        ] {
            let mut input = example();
            *input.pointer_mut(path).unwrap() = value;
            assert!(
                serde_json::from_value::<Cv>(input)
                    .and_then(|cv| cv.validate().map_err(serde::de::Error::custom))
                    .is_err(),
                "{path}"
            );
        }
        let mut typo = example();
        typo["header"]["emial"] = json!("unexpected");
        assert!(serde_json::from_value::<Cv>(typo).is_err());
        serde_json::from_value::<Cv>(example())
            .unwrap()
            .validate()
            .unwrap();
    }

    #[test]
    fn complete_cv_preserves_section_and_entry_order() {
        let mut value = example();
        value["sections"].as_array_mut().unwrap().reverse();
        round_trip::<Cv>(value);
    }

    #[test]
    fn every_section_requires_typed_entries() {
        let mut cv = example();
        for section in cv["sections"].as_array_mut().unwrap() {
            section["entries"] = json!([{}]);
            assert!(
                serde_json::from_value::<Section>(section.clone()).is_err(),
                "{section}"
            );
        }
    }

    fn example() -> Value {
        serde_json::from_str(include_str!("../../cv.json")).unwrap()
    }

    #[test]
    fn month_requires_a_real_year_and_month() {
        round_trip::<Month>(json!("2024-09"));
        for bad in [
            "2024-00", "2024-13", "2024-1", "0000-11", "xxxx-02", "2024/12", "2024-+1", "日月1",
        ] {
            assert!(
                serde_json::from_value::<Month>(json!(bad)).is_err(),
                "{bad}"
            );
        }
    }

    fn round_trip<T: serde::de::DeserializeOwned + serde::Serialize>(input: Value) {
        let parsed: T = serde_json::from_value(input.clone()).unwrap();
        assert_eq!(serde_json::to_value(parsed).unwrap(), input);
    }

    #[test]
    fn header_contacts_are_optional() {
        round_trip::<Header>(json!({"name":"Alex Morgan"}));
        round_trip::<Header>(
            json!({"name":"Alex Morgan","email":"alex@example.com","linkedin":"https://linkedin.com/in/alex","github":"https://github.com/alex"}),
        );
        assert!(serde_json::from_str::<Header>("{}").is_err());
    }
}
