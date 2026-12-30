#set page(paper: "a4", margin: 12mm)
#set text(font: sys.inputs.at("font", default: "Liberation Sans"), size: 11pt, lang: "en")
#set par(leading: 5.1pt, spacing: 5pt)
#set list(indent: 0pt, body-indent: 14pt)
#show link: underline
#show heading.where(level: 1): it => block(above: 14pt, below: 7pt, inset: (bottom: 2pt), stroke: (bottom: 0.6pt), width: 100%)[
  #text(size: 12pt, weight: "bold", upper(it.body))
]

#let web(url) = link(url, url.replace(regex("^https?://(www[.])?"), ""))

#let header(person) = {
  text(size: 23pt, weight: "bold", person.name)
  let contacts = (
    if "email" in person { link("mailto:" + person.email, person.email) },
    if "linkedin" in person { web(person.linkedin) },
    if "github" in person { web(person.github) },
  ).filter(item => item != none)
  if contacts.len() > 0 {
    linebreak()
    contacts.join([ | ])
  }
}

#let summary(item) = item.text

#let date(value) = {
  if value == none { return "Present" }
  let months = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
  let (year, month) = value.split("-")
  months.at(int(month) - 1) + " " + year
}

#let period(item) = date(item.start) + " – " + date(item.end)
#let row(left, right) = grid(columns: (1fr, auto), column-gutter: 6pt, left, right)
#let bullets(item) = {
  if item.bullets.len() > 0 { list(..item.bullets) }
}

#let education(item) = [
  #row(strong(item.institution), period(item))
  #emph(item.qualification) \
  #item.summary
  #bullets(item)
]

#let role(item) = [
  #row(strong(item.title), period(item))
  #row(emph(item.employer), emph(item.location))
  #item.summary
  #bullets(item)
]

#let project(item) = [
  #strong(item.name) \
  #emph(item.stack.join(", ")) \
  #item.summary
  #bullets(item)
  #align(left)[_Project Link:_ #web(item.github)]
]

#let publication(item) = [
  #row(strong(item.title), date(item.date))
  #item.authors.join(", ") \
  #emph(item.journal) \
  #item.summary
  #bullets(item)
  #align(left)[_Publication Link:_ #web(item.url)]
]

#let certification(item) = [
  #row(strong(item.name), date(item.date))
  #item.institution
]

#let award(item) = [
  #certification(item) \
  #item.summary
]

#let skill(item) = [*#(item.category):* #item.skills.join(", ")]

#let layouts = (
  skills: ("Skills", skill),
  certifications: ("Certifications", certification),
  awards: ("Awards / Honours", award),
  publications: ("Publications", publication),
  projects: ("Projects", project),
  work_experience: ("Work Experience", role),
  volunteering: ("Extracurricular / Volunteering", role),
  education: ("Education", education),
  summary: ("Summary", summary),
)

#let render(cv) = {
  header(cv.header)
  for section in cv.sections {
    if section.entries.len() == 0 or section.type not in layouts { continue }
    let (title, display) = layouts.at(section.type)
    heading(level: 1, title)
    for (index, item) in section.entries.enumerate() {
      if index > 0 { v(4pt) }
      display(item)
    }
  }
}

#render(json("cv.json"))
