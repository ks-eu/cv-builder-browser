use crate::cv::Cv;
use std::sync::LazyLock;
use typst::diag::{FileError, FileResult, SourceResult};
use typst::foundations::{Bytes, Datetime, Duration};
use typst::syntax::{FileId, RootedPath, Source, VirtualPath, VirtualRoot};
use typst::text::{Font, FontBook};
use typst::utils::LazyHash;
use typst::{Library, LibraryExt, World};
use typst_kit::fonts::{self, FontStore};

static TEMPLATE: LazyLock<Source> =
    LazyLock::new(|| Source::new(file_id("cv.typ"), include_str!("../../cv.typ").into()));
static DATA_ID: LazyLock<FileId> = LazyLock::new(|| file_id("cv.json"));
static LIBRARY: LazyLock<LazyHash<Library>> = LazyLock::new(|| LazyHash::new(Library::default()));
static FONTS: LazyLock<FontStore> = LazyLock::new(|| {
    let mut fonts = FontStore::new();
    fonts.extend(fonts::system());
    fonts.extend(fonts::embedded());
    fonts
});

#[derive(Debug)]
pub enum CvError {
    Json(serde_json::Error),
    Invalid(&'static str),
    Compilation(String),
}

/// Parses a complete CV and renders a PDF synchronously using embedded Typst.
pub fn generate_pdf(input: &[u8]) -> Result<Vec<u8>, CvError> {
    let cv: Cv = serde_json::from_slice(input).map_err(CvError::Json)?;
    cv.validate().map_err(CvError::Invalid)?;
    let json = serde_json::to_vec(&cv).map_err(CvError::Json)?;
    compile(TEMPLATE.clone(), json)
}

fn file_id(path: &str) -> FileId {
    RootedPath::new(
        VirtualRoot::Project,
        VirtualPath::new(path).expect("valid virtual path"),
    )
    .intern()
}

struct CvWorld {
    template: Source,
    data: Bytes,
}

impl World for CvWorld {
    fn library(&self) -> &LazyHash<Library> {
        &LIBRARY
    }

    fn book(&self) -> &LazyHash<FontBook> {
        FONTS.book()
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
        FONTS.font(index)
    }

    fn today(&self, _: Option<Duration>) -> Option<Datetime> {
        None
    }
}

fn compile(template: Source, json: Vec<u8>) -> Result<Vec<u8>, CvError> {
    let world = CvWorld {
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn invalid_template_returns_diagnostics() {
        assert!(matches!(
            compile(Source::detached("#let ="), vec![]),
            Err(CvError::Compilation(message)) if message.contains("expected")
        ));
    }
}
