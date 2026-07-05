require "test_helper"

class Api::SessionsTest < ActionDispatch::IntegrationTest
  include ApiTestHelpers

  test "requires authentication for list" do
    get api_sessions_path, as: :json
    assert_response :unauthorized
    assert_equal "Not authenticated", response.parsed_body["detail"]
  end

  test "requires authentication for create" do
    post api_sessions_path, params: session_payload, as: :json
    assert_response :unauthorized
  end

  test "creates lists shows updates and deletes a session for the owner" do
    auth = register_user!
    token = auth["access_token"]
    owner_id = auth["user"]["id"]

    post api_sessions_path,
         params: session_payload(title: "Sprint Planning"),
         headers: bearer(token),
         as: :json
    assert_response :success
    created = response.parsed_body
    assert_equal owner_id, created["owner_id"]
    assert_equal "Sprint Planning", created["title"]
    assert_equal ["Ship by Friday"], created.dig("notes", "action_items")

    session_id = created["id"]

    get api_session_path(session_id), headers: bearer(token), as: :json
    assert_response :success
    assert_equal "Sprint Planning", response.parsed_body["title"]

    get api_sessions_path, headers: bearer(token), as: :json
    assert_response :success
    assert_includes response.parsed_body.map { |row| row["id"] }, session_id

    patch api_session_path(session_id),
          params: { title: "Sprint Planning (edited)", notes: { requirements: ["API done"], action_items: ["Deploy"] } },
          headers: bearer(token),
          as: :json
    assert_response :success
    assert_equal "Sprint Planning (edited)", response.parsed_body["title"]
    assert_equal ["Deploy"], response.parsed_body.dig("notes", "action_items")

    delete api_session_path(session_id), headers: bearer(token), as: :json
    assert_response :success
    assert_equal({ "ok" => true }, response.parsed_body)

    get api_session_path(session_id), headers: bearer(token), as: :json
    assert_response :not_found
    assert_equal "Session not found", response.parsed_body["detail"]
  end

  test "scopes sessions to the authenticated user" do
    alice = register_user!(email: "alice-#{SecureRandom.hex(4)}@example.com", name: "Alice")
    bob = register_user!(email: "bob-#{SecureRandom.hex(4)}@example.com", name: "Bob")

    post api_sessions_path,
         params: session_payload(title: "Alice private meeting"),
         headers: bearer(alice["access_token"]),
         as: :json
    assert_response :success
    session_id = response.parsed_body["id"]

    get api_sessions_path, headers: bearer(bob["access_token"]), as: :json
    assert_response :success
    assert_not_includes response.parsed_body.map { |row| row["id"] }, session_id

    get api_session_path(session_id), headers: bearer(bob["access_token"]), as: :json
    assert_response :not_found

    patch api_session_path(session_id),
          params: { title: "Hijacked" },
          headers: bearer(bob["access_token"]),
          as: :json
    assert_response :not_found

    delete api_session_path(session_id), headers: bearer(bob["access_token"]), as: :json
    assert_response :not_found
  end

  test "returns not found for invalid session ids" do
    auth = register_user!

    get api_session_path("not-a-valid-id"), headers: bearer(auth["access_token"]), as: :json
    assert_response :not_found
    assert_equal "Session not found", response.parsed_body["detail"]
  end
end
