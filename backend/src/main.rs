use axum::{
    Json, Router,
    body::Bytes,
    extract::{DefaultBodyLimit, FromRequest, Request, State},
    http::{HeaderMap, StatusCode, header},
    response::{IntoResponse, Response},
    routing::post,
};
use backend::{CvError, generate_pdf};
use std::sync::Arc;
use tokio::{net::TcpListener, sync::Semaphore};

#[tokio::main]
async fn main() -> std::io::Result<()> {
    let app = Router::new()
        .route(
            "/cv/pdf",
            post(pdf).layer(DefaultBodyLimit::max(2 * 1024 * 1024)),
        )
        .with_state(Arc::new(Semaphore::new(1)));
    let listener = TcpListener::bind("127.0.0.1:3000").await?;
    println!("Listening on http://{}", listener.local_addr()?);
    axum::serve(listener, app).await
}

fn error(status: StatusCode, code: &str, message: &str) -> Response {
    (
        status,
        [(header::CACHE_CONTROL, "no-store")],
        Json(serde_json::json!({"error":code,"message":message})),
    )
        .into_response()
}

fn invalid_json() -> Response {
    error(
        StatusCode::BAD_REQUEST,
        "invalid_json",
        "Expected a UTF-8 JSON document.",
    )
}

fn render_failed() -> Response {
    error(
        StatusCode::INTERNAL_SERVER_ERROR,
        "render_failed",
        "Could not generate the PDF.",
    )
}

fn render_error(err: CvError) -> Response {
    match err {
        CvError::Json(err) if err.is_syntax() || err.is_eof() => invalid_json(),
        CvError::Json(_) => error(
            StatusCode::UNPROCESSABLE_ENTITY,
            "invalid_cv",
            "Check the CV fields and their types.",
        ),
        CvError::Invalid(message) => error(StatusCode::UNPROCESSABLE_ENTITY, "invalid_cv", message),
        CvError::Compilation(_) => render_failed(),
    }
}

fn accepts_json(headers: &HeaderMap) -> bool {
    let mut types = headers.get_all(header::CONTENT_TYPE).iter();
    let is_json = types
        .next()
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.split(';').next())
        .is_some_and(|v| v.trim().eq_ignore_ascii_case("application/json"));
    let plain = headers
        .get_all(header::CONTENT_ENCODING)
        .iter()
        .all(|v| v.as_bytes().eq_ignore_ascii_case(b"identity"));
    is_json && types.next().is_none() && plain
}

async fn pdf(State(permits): State<Arc<Semaphore>>, request: Request) -> Response {
    if !accepts_json(request.headers()) {
        return error(
            StatusCode::UNSUPPORTED_MEDIA_TYPE,
            "unsupported_media_type",
            "Send uncompressed application/json.",
        );
    }
    let bytes = match Bytes::from_request(request, &()).await {
        Ok(bytes) => bytes,
        Err(err) if err.status() == StatusCode::PAYLOAD_TOO_LARGE => {
            return error(
                StatusCode::PAYLOAD_TOO_LARGE,
                "payload_too_large",
                "Request body exceeds 2 MiB.",
            );
        }
        Err(_) => {
            return error(
                StatusCode::BAD_REQUEST,
                "invalid_body",
                "Could not read the request body.",
            );
        }
    };
    if std::str::from_utf8(&bytes).is_err() {
        return invalid_json();
    }
    render(permits, move || generate_pdf(&bytes)).await
}

async fn render(
    permits: Arc<Semaphore>,
    generate: impl FnOnce() -> Result<Vec<u8>, CvError> + Send + 'static,
) -> Response {
    let Ok(permit) = permits.try_acquire_owned() else {
        return error(
            StatusCode::SERVICE_UNAVAILABLE,
            "renderer_busy",
            "The renderer is busy. Try again shortly.",
        );
    };
    // A disconnected client can drop the handler while the blocking worker keeps running.
    let worker = tokio::task::spawn_blocking(move || {
        let _permit = permit;
        generate()
    });
    match worker.await {
        Ok(Ok(pdf)) => (
            [
                (header::CONTENT_TYPE, "application/pdf"),
                (
                    header::CONTENT_DISPOSITION,
                    r#"attachment; filename="cv.pdf""#,
                ),
                (header::CACHE_CONTROL, "no-store"),
            ],
            pdf,
        )
            .into_response(),
        Ok(Err(err)) => render_error(err),
        Err(_) => render_failed(),
    }
}

#[cfg(test)]
mod tests;
