use crate::cv::Cv;
use std::sync::LazyLock;
use typst::diag::{FileError, FileResult, SourceResult};
use typst::foundations::{Bytes, Datetime, Dict, Duration, Value};
use typst::syntax::{FileId, RootedPath, Source, VirtualPath, VirtualRoot};
use typst::text::{Font, FontBook};
use typst::utils::LazyHash;
use typst::{Library, LibraryExt, World};
use typst_kit::fonts::FontStore;

static TEMPLATE: LazyLock<Source> =
    LazyLock::new(|| Source::new(file_id("cv.typ"), include_str!("../../cv.typ").into()));
static DATA_ID: LazyLock<FileId> = LazyLock::new(|| file_id("cv.json"));
static BUNDLED: LazyLock<Vec<Font>> = LazyLock::new(|| {
    [
        include_bytes!("../fonts/LiberationSans-Regular.ttf").as_slice(),
        include_bytes!("../fonts/LiberationSans-Bold.ttf"),
        include_bytes!("../fonts/LiberationSans-Italic.ttf"),
        include_bytes!("../fonts/LiberationSans-BoldItalic.ttf"),
    ]
    .into_iter()
    .map(|file| Font::new(Bytes::new(file), 0).expect("valid bundled font"))
    .collect()
});
static DEFAULT: LazyLock<Style> = LazyLock::new(|| Style::new([]).unwrap());

struct Style {
    library: LazyHash<Library>,
    fonts: FontStore,
}

impl Style {
    fn new(files: impl IntoIterator<Item = Bytes>) -> Result<Self, CvError> {
        let mut fonts = FontStore::new();
        let mut family = None;
        for file in files {
            let font = Font::new(file, 0).ok_or(CvError::Invalid("Could not read this font."))?;
            let info = font.info().clone();
            if family.get_or_insert(info.family.clone()) != &info.family {
                return Err(CvError::Invalid("Choose files from one font family."));
            }
            fonts.push((font, info));
        }
        if family.as_deref() != Some("Liberation Sans") {
            for font in BUNDLED.iter() {
                fonts.push((font.clone(), font.info().clone()));
            }
        }
        let family = family.unwrap_or_else(|| "Liberation Sans".to_owned());
        let mut inputs = Dict::new();
        inputs.insert("font".into(), Value::Str(family.into()));
        let library = Library::builder().with_inputs(inputs).build();
        Ok(Self {
            library: LazyHash::new(library),
            fonts,
        })
    }
}

#[derive(Debug)]
pub enum CvError {
    Json(serde_json::Error),
    Invalid(&'static str),
    Compilation(String),
}

/// Parses a complete CV and renders a PDF synchronously using embedded Typst.
pub fn generate_pdf(input: &[u8]) -> Result<Vec<u8>, CvError> {
    render(input, &DEFAULT)
}

fn render(input: &[u8], style: &Style) -> Result<Vec<u8>, CvError> {
    let cv: Cv = serde_json::from_slice(input).map_err(CvError::Json)?;
    cv.validate().map_err(CvError::Invalid)?;
    let json = serde_json::to_vec(&cv).map_err(CvError::Json)?;
    compile(TEMPLATE.clone(), json, style)
}

fn file_id(path: &str) -> FileId {
    RootedPath::new(
        VirtualRoot::Project,
        VirtualPath::new(path).expect("valid virtual path"),
    )
    .intern()
}

struct CvWorld<'a> {
    style: &'a Style,
    template: Source,
    data: Bytes,
}

impl World for CvWorld<'_> {
    fn library(&self) -> &LazyHash<Library> {
        &self.style.library
    }

    fn book(&self) -> &LazyHash<FontBook> {
        self.style.fonts.book()
    }

    fn main(&self) -> FileId {
        self.template.id()
    }

    fn source(&self, id: FileId) -> FileResult<Source> {
        if id == self.main() {
            Ok(self.template.clone())
        } else {
            Err(FileError::AccessDenied)
        }
    }

    fn file(&self, id: FileId) -> FileResult<Bytes> {
        if id == *DATA_ID {
            Ok(self.data.clone())
        } else {
            self.source(id)
                .map(|source| Bytes::from_string(source.text().to_owned()))
        }
    }

    fn font(&self, index: usize) -> Option<Font> {
        self.style.fonts.font(index)
    }

    fn today(&self, _: Option<Duration>) -> Option<Datetime> {
        None
    }
}

fn compile(template: Source, json: Vec<u8>, style: &Style) -> Result<Vec<u8>, CvError> {
    let world = CvWorld {
        style,
        template,
        data: Bytes::new(json),
    };
    let document = compilation_result(typst::compile(&world).output)?;
    compilation_result(typst_pdf::pdf(&document, &typst_pdf::PdfOptions::default()))
}

fn compilation_result<T>(result: SourceResult<T>) -> Result<T, CvError> {
    result.map_err(|diagnostics| {
        CvError::Compilation(
            diagnostics
                .iter()
                .map(|diagnostic| diagnostic.message.as_str())
                .collect::<Vec<_>>()
                .join("\n"),
        )
    })
}

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen]
pub fn render_pdf(
    cv_json: &str,
    font_family: &str,
    font_files: Vec<js_sys::Uint8Array>,
) -> Result<Vec<u8>, String> {
    let result = if font_files.is_empty() && font_family == "Liberation Sans" {
        generate_pdf(cv_json.as_bytes())
    } else if font_files.is_empty() {
        return Err("Choose an available font.".into());
    } else {
        // Browser family names can be localised. Use the font's own metadata for Typst.
        Style::new(font_files.iter().map(|file| Bytes::new(file.to_vec())))
            .and_then(|style| render(cv_json.as_bytes(), &style))
    };
    result.map_err(|err| match err {
        CvError::Invalid(message) => message.to_owned(),
        CvError::Json(_) => "Check the CV fields and their types.".into(),
        CvError::Compilation(_) => "Could not generate the PDF.".into(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn invalid_template_returns_diagnostics() {
        assert!(matches!(
            compile(Source::detached("#let ="), vec![], &DEFAULT),
            Err(CvError::Compilation(message)) if message.contains("expected")
        ));
    }
}
